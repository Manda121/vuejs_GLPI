<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { XMLParser, XMLBuilder } from 'fast-xml-parser';

const props = defineProps({
    productId: {
        type: [String, Number],
        required: true
    }
});

const loading = ref(false);
const error = ref(null);
const warning = ref(null);

const produit = ref(null);
const stocks = ref([]);

const parser = new XMLParser({});
// On active explicitement la gestion des attributs avec le préfixe @_
const builder = new XMLBuilder({
    format: true,
    ignoreAttributes: false,
    attributeNamePrefix: "@_"
});

// Instance pour l'API PrestaShop Native
const api = axios.create({
    baseURL: '/api',
    headers: {
        'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':')
    }
});

const normalizeToArray = (value) => {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
};

// Récupérer les détails complets d'un stock physique depuis l'API
const getStockDetails = async (idStockAvailable) => {
    if (!idStockAvailable) return null;
    try {
        const res = await api.get(`/stock_availables/${idStockAvailable}`);
        return parser.parse(res.data)?.prestashop?.stock_available;
    } catch (err) {
        console.error("Erreur récupération stock:", err);
        return null;
    }
};

// Récupérer les noms des attributs (Couleur, Taille...)
const getComboDetails = async (idProductAttribute) => {
    if (!idProductAttribute || idProductAttribute === "0") return [];
    try {
        const resCombo = await api.get(`/combinations/${idProductAttribute}`);
        const combo = parser.parse(resCombo.data)?.prestashop?.combination;
        const values = normalizeToArray(combo?.associations?.product_option_values?.product_option_value);
        let details = [];

        for (const v of values) {
            const resVal = await api.get(`/product_option_values/${v.id}`);
            const valData = parser.parse(resVal.data)?.prestashop?.product_option_value;
            const valName = Array.isArray(valData.name.language) ? valData.name.language[0] : valData.name.language;

            const idGroup = valData.id_attribute_group;
            const resOpt = await api.get(`/product_options/${idGroup}`);
            const optData = parser.parse(resOpt.data)?.prestashop?.product_option;
            const optName = Array.isArray(optData.name.language) ? optData.name.language[0] : optData.name.language;

            details.push({ option: optName, valeur: valName });
        }
        return details;
    } catch (err) {
        return [];
    }
};

// Fonction principale de chargement
const fetchStockData = async () => {
    loading.value = true;
    error.value = null;
    warning.value = null;
    stocks.value = [];
    produit.value = null;

    try {
        const resProd = await api.get(`/products/${props.productId}`, {
            params: { 'display': 'full' }
        });
        const prodData = parser.parse(resProd.data)?.prestashop?.product;

        if (!prodData) {
            warning.value = "Produit introuvable.";
            return;
        }

        produit.value = prodData;
        const combinations = normalizeToArray(prodData?.associations?.combinations?.combination);

        if (combinations.length > 0) {
            for (const combo of combinations) {
                const idCombo = combo.id;
                const resStockLink = await api.get('/stock_availables', {
                    params: {
                        'filter[id_product]': `[${props.productId}]`,
                        'filter[id_product_attribute]': `[${idCombo}]`,
                        'display': 'full'
                    }
                });

                const stockLinkRoot = parser.parse(resStockLink.data)?.prestashop?.stock_availables;
                const stockLink = normalizeToArray(stockLinkRoot?.stock_available)[0];

                const stockComplet = await getStockDetails(stockLink?.id);
                const attributes = await getComboDetails(idCombo);

                if (stockComplet) {
                    stocks.value.push({
                        id_stock_available: stockComplet.id,
                        id_product_attribute: idCombo,
                        details: attributes,
                        quantity: parseInt(stockComplet.quantity || 0, 10),
                        quantiteAAjouter: 0,
                        stockOriginal: stockComplet
                    });
                }
            }
        } else {
            const resStockLink = await api.get('/stock_availables', {
                params: {
                    'filter[id_product]': `[${props.productId}]`,
                    'filter[id_product_attribute]': '[0]',
                    'display': 'full'
                }
            });

            const stockLinkRoot = parser.parse(resStockLink.data)?.prestashop?.stock_availables;
            const stockLink = normalizeToArray(stockLinkRoot?.stock_available)[0];

            const stockComplet = await getStockDetails(stockLink?.id);

            if (stockComplet) {
                stocks.value.push({
                    id_stock_available: stockComplet.id,
                    id_product_attribute: "0",
                    details: [],
                    quantity: parseInt(stockComplet.quantity || 0, 10),
                    quantiteAAjouter: 0,
                    stockOriginal: stockComplet
                });
            }
        }

    } catch (err) {
        error.value = "Erreur lors de la récupération du stock.";
    } finally {
        loading.value = false;
    }
};

// MISE À JOUR : Modification de la quantité PUIS insertion du mouvement de stock
const appliquerAjustement = async (stockItem) => {
    if (stockItem.quantiteAAjouter === 0) {
        return;
    }

    const delta = stockItem.quantiteAAjouter;
    const nouvelleQuantiteTotale = stockItem.quantity + delta;

    if (nouvelleQuantiteTotale < 0) {
        alert("Le stock final ne peut pas être négatif !");
        return;
    }

    try {
        // --- ÉTAPE 1 : Mettre à jour la quantité globale dans stock_availables ---
        const xmlStockObj = {
            prestashop: {
                stock_available: {
                    id: stockItem.id_stock_available,
                    id_product: props.productId,
                    id_product_attribute: stockItem.id_product_attribute,
                    id_shop: stockItem.stockOriginal.id_shop || 1,
                    id_shop_group: stockItem.stockOriginal.id_shop_group || 0,
                    quantity: nouvelleQuantiteTotale,
                    depends_on_stock: stockItem.stockOriginal.depends_on_stock || 0,
                    out_of_stock: stockItem.stockOriginal.out_of_stock || 0
                }
            }
        };

        const xmlStockData = builder.build(xmlStockObj);

        const resStock = await api.put(
            `/stock_availables/${stockItem.id_stock_available}`,
            xmlStockData,
            { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
        );

        const updatedStock = parser.parse(resStock.data)?.prestashop?.stock_available;

        if (!updatedStock) {
            alert("Erreur lors de la mise à jour de la quantité globale.");
            return;
        }

        // --- ÉTAPE 2 : Ajouter la ligne d'historique dans stock_mvts ---
        const reasonId = delta > 0 ? 1 : 2;

        // Récupération du prix HT depuis le produit
        const prixHT = produit.value?.wholesale_price || produit.value?.price || 0;

        // Génération de la date actuelle au format YYYY-MM-DD HH:mm:ss requis par PrestaShop
        const maintenant = new Date();
        const dateAddFormatted = maintenant.toISOString().slice(0, 10) + ' ' + maintenant.toTimeString().slice(0, 8);

        // Récupération du nom du produit
        const nomProduit = Array.isArray(produit.value?.name?.language)
            ? produit.value.name.language[0]
            : (produit.value?.name?.language || 'Produit sans nom');

        const xmlMvtObj = {
            prestashop: {
                stock_mvt: {
                    id_product: props.productId,
                    id_product_attribute: stockItem.id_product_attribute || 0,
                    id_warehouse: 0,
                    id_currency: 1,
                    id_employee: 1,
                    id_stock: stockItem.stockOriginal.id_stock || stockItem.id_stock_available,
                    id_stock_mvt_reason: reasonId,
                    id_order: 0,
                    id_supply_order: 0,
                    product_name: {
                        // Grâce à l'option du builder, @_id va devenir id="1" sur la balise <language>
                        language: {
                            '@_id': '1',
                            '#text': nomProduit
                        }
                    },
                    ean13: produit.value?.ean13 || '',
                    upc: produit.value?.upc || '',
                    reference: produit.value?.reference || '',
                    mpn: produit.value?.mpn || '',
                    physical_quantity: Math.abs(delta),
                    sign: delta > 0 ? 1 : -1,
                    last_wa: 0,
                    current_wa: 0,
                    price_te: parseFloat(prixHT).toFixed(6),
                    date_add: dateAddFormatted,
                    management_type: 'WA'
                }
            }
        };

        const xmlMvtData = builder.build(xmlMvtObj);

        // Appel POST vers l'API
        await api.post(
            '/stock_movements',
            xmlMvtData,
            { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
        );

        // --- ÉTAPE 3 : Rendre les changements visibles sur l'interface ---
        stockItem.quantity = parseInt(updatedStock.quantity, 10);
        stockItem.quantiteAAjouter = 0; // Reset du champ de saisie
        stockItem.stockOriginal = updatedStock;

        alert(`Le stock a été modifié de [ ${delta > 0 ? '+' : ''}${delta} ] et le mouvement a été enregistré avec succès !`);

    } catch (err) {
        console.error("Erreur lors de l'opération :", err);

        if (err.response && err.response.data) {
            try {
                const parsedErr = parser.parse(err.response.data);
                const errorMsg = parsedErr?.prestashop?.errors?.error?.message;
                if (errorMsg) {
                    alert(`Erreur API PrestaShop : ${errorMsg}`);
                    return;
                }
            } catch (pErr) { }
        }
        alert("Une erreur est survenue lors de la mise à jour ou de la création du mouvement.");
    }
};

onMounted(() => {
    if (props.productId) {
        fetchStockData();
    }
});
</script>

<template>
    <div class="stock-container">
        <div v-if="loading">Chargement...</div>
        <div v-if="error" class="error-msg">{{ error }}</div>
        <div v-if="warning" class="warning-msg">{{ warning }}</div>

        <div v-if="!loading && !error && produit">
            <h3>
                {{ Array.isArray(produit.name?.language) ? produit.name.language[0] : produit.name?.language }}
            </h3>
            <p class="reference">Référence : {{ produit.reference }}</p>

            <table>
                <thead>
                    <tr>
                        <th>Variante</th>
                        <th>Stock Actuel</th>
                        <th>Quantité à ajouter / enlever</th>
                        <th>Aperçu final</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="stock in stocks" :key="stock.id_product_attribute">
                        <td>
                            <span v-if="stock.id_product_attribute === '0'">Produit Standard</span>
                            <div v-else>
                                <div v-for="(item, index) in stock.details" :key="index">
                                    <strong>{{ item.option }} :</strong> {{ item.valeur }}
                                </div>
                            </div>
                        </td>
                        <td>
                            <span :class="stock.quantity > 0 ? 'txt-vert' : 'txt-rouge'">
                                <strong>{{ stock.quantity }}</strong> unités
                            </span>
                        </td>
                        <td>
                            <input type="number" v-model.number="stock.quantiteAAjouter" class="input-stock"
                                placeholder="0" />
                        </td>
                        <td>
                            <span class="txt-bleu">
                                {{ stock.quantity + stock.quantiteAAjouter }} u.
                            </span>
                        </td>
                        <td>
                            <button type="button" @click="appliquerAjustement(stock)" class="btn-modifier">
                                Valider
                            </button>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>
