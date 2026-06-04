<script setup>
import { ref, onMounted } from 'vue';
import { Category } from '@/models/Category';
import { Product } from '@/models/Product';

import Loading from '@/components/inc/Loading.vue';
import Warning from '@/components/inc/Warning.vue';
import Error from '@/components/inc/Error.vue';

import Rapport from '@/components/frontoffice/rapport/Rapport.vue';

import axios from 'axios';
import { XMLParser, XMLBuilder } from 'fast-xml-parser';

const categories = ref([]);
const products = ref([]);

const loading = ref(false);
const error = ref(null);
const warning = ref(null);

const quantite = ref(0);
const quantite_add = ref(0);

const limite = ref(0);

const stocks = ref([]);

const rapport = ref(false);

const selected_categorie = ref(null);
const selected_categorie_add = ref(null);

const parser = new XMLParser({});
// On active explicitement la gestion des attributs avec le préfixe @_
const builder = new XMLBuilder({
    format: true,
    ignoreAttributes: false,
    attributeNamePrefix: "@_"
});

const api = axios.create({
    baseURL: '/api',
    headers: {
        'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':')
    }
});

const STOCK_REMOVE_REPORT_KEY = 'stock_remove_report';
const STOCK_ADD_REPORT_KEY = 'stock_add_report';

const appendStockReport = (stockItem, produit, quantiteRetiree) => {
    const nomProduit = Array.isArray(stockItem.productData?.name?.language)
        ? stockItem.productData.name.language[0]
        : (stockItem.productData?.name?.language || 'Produit sans nom');

    const entry = {
        id_product: produit.getId(),
        id_product_attribute: stockItem.id_product_attribute || 0,
        nom_produit: nomProduit,
        quantite_retiree: quantiteRetiree,
        date: new Date().toISOString()
    };

    let current = [];
    try {
        const raw = localStorage.getItem(STOCK_REMOVE_REPORT_KEY);
        current = raw ? JSON.parse(raw) : [];
    } catch (err) {
        current = [];
    }

    current.push(entry);
    localStorage.setItem('quantite', quantite.value);
    localStorage.setItem(STOCK_REMOVE_REPORT_KEY, JSON.stringify(current));
};

const appendStockReportAdd = (stockItem, produit, quantiteRetiree) => {
    const nomProduit = Array.isArray(stockItem.productData?.name?.language)
        ? stockItem.productData.name.language[0]
        : (stockItem.productData?.name?.language || 'Produit sans nom');

    const entry = {
        id_product: produit.getId(),
        id_product_attribute: stockItem.id_product_attribute || 0,
        nom_produit: nomProduit,
        quantite_retiree: quantiteRetiree,
        date: new Date().toISOString()
    };

    let current = [];
    try {
        const raw = localStorage.getItem(STOCK_ADD_REPORT_KEY);
        current = raw ? JSON.parse(raw) : [];
    } catch (err) {
        current = [];
    }

    current.push(entry);
    localStorage.setItem('quantiteadd', quantite_add.value);
    localStorage.setItem(STOCK_ADD_REPORT_KEY, JSON.stringify(current));
};

async function RemoveStock () {
    stocks.value = [];
    error.value = null;
    warning.value = null;
    loading.value = true;

    if (!selected_categorie.value) {
        warning.value = "Veuillez sélectionner une catégorie.";
        loading.value = false;
        return;
    }

    const quantiteDemandee = parseInt(quantite.value, 10);
    // if (!Number.isFinite(quantiteDemandee) || quantiteDemandee <= 0) {
    //     warning.value = "Veuillez saisir une quantité valide.";
    //     loading.value = false;
    //     return;
    // }

    const quantiteAdd = parseInt(quantite_add.value, 10);
    // if (!Number.isFinite(quantiteAdd) || quantiteAdd <= 0) {
    //    warning.value = "Veuillez saisir une quantité valide.";
    //    loading.value = false;
    //    return;
    // }

    products.value = await Product.getAll();

    for (let i = 0; i < products.value.length; i++) {
        if (products.value[i].getIdCategoryDefault().getId() == selected_categorie_add.value.getId()) {
            const stockItems = await fetchStockDataadd(products.value[i], quantiteAdd);

            for (const stockItem of stockItems) {
                await appliquerAjustementAdd(stockItem, products.value[i]);
            }
        }
    }

    for (let i = 0; i < products.value.length; i++) {
        if (products.value[i].getIdCategoryDefault().getId() == selected_categorie.value.getId()) {
            const stockItems = await fetchStockData(products.value[i], quantiteDemandee);

            for (const stockItem of stockItems) {
                await appliquerAjustement(stockItem, products.value[i]);
            }
        }
    }

    rapport.value = true;

    loading.value = false;
}

const normalizeToArray = (value) => {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
};

async function loadCategorie() {
    categories.value = await Category.getAll();
}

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
const fetchStockData = async (produit, quantiteDemandee) => {
    const stockItems = [];
    // stocks.value = [];

    // console.log('produit: ', produit.getId());

    try {
        const resProd = await api.get(`/products/${produit.getId()}`, {
            params: { 'display': 'full' }
        });
        
        const prodData = parser.parse(resProd.data)?.prestashop?.product;

        if (!prodData) {
            warning.value = "Produit introuvable.";
            return;
        }

        const combinations = normalizeToArray(prodData?.associations?.combinations?.combination);

        if (combinations.length > 0) {
            for (const combo of combinations) {
                const idCombo = combo.id;
                const resStockLink = await api.get('/stock_availables', {
                    params: {
                        'filter[id_product]': `[${produit.getId()}]`,
                        'filter[id_product_attribute]': `[${idCombo}]`,
                        'display': 'full'
                    }
                });

                const stockLinkRoot = parser.parse(resStockLink.data)?.prestashop?.stock_availables;
                const stockLink = normalizeToArray(stockLinkRoot?.stock_available)[0];

                const stockComplet = await getStockDetails(stockLink?.id);
                const attributes = await getComboDetails(idCombo);

                if (stockComplet) {
                    const item = {
                        id_stock_available: stockComplet.id,
                        id_product_attribute: idCombo,
                        details: attributes,
                        quantity: parseInt(stockComplet.quantity || 0, 10),
                        quantiteAAjouter: quantiteDemandee,
                        stockOriginal: stockComplet,
                        productData: prodData
                    };

                    stocks.value.push(item);
                    stockItems.push(item);


                }
            }
        } else {
            const resStockLink = await api.get('/stock_availables', {
                params: {
                    'filter[id_product]': `[${produit.getId()}]`,
                    'filter[id_product_attribute]': '[0]',
                    'display': 'full'
                }
            });

            const stockLinkRoot = parser.parse(resStockLink.data)?.prestashop?.stock_availables;
            const stockLink = normalizeToArray(stockLinkRoot?.stock_available)[0];

            const stockComplet = await getStockDetails(stockLink?.id);

            if (stockComplet) {
                const item = {
                    id_stock_available: stockComplet.id,
                    id_product_attribute: "0",
                    details: [],
                    quantity: parseInt(stockComplet.quantity || 0, 10),
                    quantiteAAjouter: quantiteDemandee,
                    stockOriginal: stockComplet,
                    productData: prodData
                };

                stocks.value.push(item);
                stockItems.push(item);
            }
        }

    } catch (err) {
        error.value = "Erreur lors de la récupération du stock.";
    } finally {
        return stockItems;
    }
};


// Fonction principale de chargement
const fetchStockDataadd = async (produit, quantiteAdd) => {
    const stockItems = [];
    // stocks.value = [];

    // console.log('produit: ', produit.getId());

    try {
        const resProd = await api.get(`/products/${produit.getId()}`, {
            params: { 'display': 'full' }
        });
        const prodData = parser.parse(resProd.data)?.prestashop?.product;

        if (!prodData) {
            warning.value = "Produit introuvable.";
            return;
        }

        const combinations = normalizeToArray(prodData?.associations?.combinations?.combination);

        if (combinations.length > 0) {
            for (const combo of combinations) {
                const idCombo = combo.id;
                const resStockLink = await api.get('/stock_availables', {
                    params: {
                        'filter[id_product]': `[${produit.getId()}]`,
                        'filter[id_product_attribute]': `[${idCombo}]`,
                        'display': 'full'
                    }
                });

                const stockLinkRoot = parser.parse(resStockLink.data)?.prestashop?.stock_availables;
                const stockLink = normalizeToArray(stockLinkRoot?.stock_available)[0];

                const stockComplet = await getStockDetails(stockLink?.id);
                const attributes = await getComboDetails(idCombo);

                if (stockComplet) {
                    const item = {
                        id_stock_available: stockComplet.id,
                        id_product_attribute: idCombo,
                        details: attributes,
                        quantity: parseInt(stockComplet.quantity || 0, 10),
                        quantiteAAjouter: quantiteAdd,
                        stockOriginal: stockComplet,
                        productData: prodData
                    };

                    stocks.value.push(item);
                    stockItems.push(item);


                }
            }
        } else {
            const resStockLink = await api.get('/stock_availables', {
                params: {
                    'filter[id_product]': `[${produit.getId()}]`,
                    'filter[id_product_attribute]': '[0]',
                    'display': 'full'
                }
            });

            const stockLinkRoot = parser.parse(resStockLink.data)?.prestashop?.stock_availables;
            const stockLink = normalizeToArray(stockLinkRoot?.stock_available)[0];

            const stockComplet = await getStockDetails(stockLink?.id);

            if (stockComplet) {
                const item = {
                    id_stock_available: stockComplet.id,
                    id_product_attribute: "0",
                    details: [],
                    quantity: parseInt(stockComplet.quantity || 0, 10),
                    quantiteAAjouter: quantiteDemandee,
                    stockOriginal: stockComplet,
                    productData: prodData
                };

                stocks.value.push(item);
                stockItems.push(item);
            }
        }

    } catch (err) {
        error.value = "Erreur lors de la récupération du stock.";
    } finally {
        return stockItems;
    }
};

// MISE À JOUR : Modification de la quantité PUIS insertion du mouvement de stock
const appliquerAjustementAdd = async (stockItem, produit) => {

    if (!Number.isFinite(stockItem.quantiteAAjouter) || stockItem.quantiteAAjouter <= 0) {
        return;
    }

    let quantiteRetiree = stockItem.quantiteAAjouter;
    if (quantiteRetiree === 0) {
        return;
    }

    if(limite.value >= 0){
        const tolim = limite.value - stockItem.quantity;
        if (tolim < quantiteRetiree && tolim > 0){
            quantiteRetiree = tolim;
        }
    }

    const delta = quantiteRetiree;
    const nouvelleQuantiteTotale = stockItem.quantity + delta;

    try {
        // --- ÉTAPE 1 : Mettre à jour la quantité globale dans stock_availables ---
        const xmlStockObj = {
            prestashop: {
                stock_available: {
                    id: stockItem.id_stock_available,
                    id_product: produit.getId(),
                    id_product_attribute: stockItem.id_product_attribute,
                    id_shop: 1,
                    id_shop_group:  0,
                    quantity: nouvelleQuantiteTotale,
                    depends_on_stock: 0,
                    out_of_stock: 0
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
        const prixHT = stockItem.productData?.wholesale_price || stockItem.productData?.price || 0;

        // Génération de la date actuelle au format YYYY-MM-DD HH:mm:ss requis par PrestaShop
        const maintenant = new Date();
        const dateAddFormatted = maintenant.toISOString().slice(0, 10) + ' ' + maintenant.toTimeString().slice(0, 8);

        // Récupération du nom du produit
        const nomProduit = Array.isArray(stockItem.productData?.name?.language)
            ? stockItem.productData.name.language[0]
            : (stockItem.productData?.name?.language || 'Produit sans nom');

        const xmlMvtObj = {
            prestashop: {
                stock_mvt: {
                    id_product: produit.getId(),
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
                    ean13: stockItem.productData?.ean13 || '',
                    upc: stockItem.productData?.upc || '',
                    reference: stockItem.productData?.reference || '',
                    mpn: stockItem.productData?.mpn || '',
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

        appendStockReportAdd(stockItem, produit, quantiteRetiree);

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


// MISE À JOUR : Modification de la quantité PUIS insertion du mouvement de stock
const appliquerAjustement = async (stockItem, produit) => {

    if (!Number.isFinite(stockItem.quantiteAAjouter) || stockItem.quantiteAAjouter <= 0) {
        return;
    }

    const quantiteRetiree = Math.min(stockItem.quantity, stockItem.quantiteAAjouter);
    if (quantiteRetiree === 0) {
        return;
    }

    const delta = -quantiteRetiree;
    const nouvelleQuantiteTotale = stockItem.quantity + delta;

    try {
        // --- ÉTAPE 1 : Mettre à jour la quantité globale dans stock_availables ---
        const xmlStockObj = {
            prestashop: {
                stock_available: {
                    id: stockItem.id_stock_available,
                    id_product: produit.getId(),
                    id_product_attribute: stockItem.id_product_attribute,
                    id_shop: 1,
                    id_shop_group:  0,
                    quantity: nouvelleQuantiteTotale,
                    depends_on_stock: 0,
                    out_of_stock: 0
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
        const prixHT = stockItem.productData?.wholesale_price || stockItem.productData?.price || 0;

        // Génération de la date actuelle au format YYYY-MM-DD HH:mm:ss requis par PrestaShop
        const maintenant = new Date();
        const dateAddFormatted = maintenant.toISOString().slice(0, 10) + ' ' + maintenant.toTimeString().slice(0, 8);

        // Récupération du nom du produit
        const nomProduit = Array.isArray(stockItem.productData?.name?.language)
            ? stockItem.productData.name.language[0]
            : (stockItem.productData?.name?.language || 'Produit sans nom');

        const xmlMvtObj = {
            prestashop: {
                stock_mvt: {
                    id_product: produit.getId(),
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
                    ean13: stockItem.productData?.ean13 || '',
                    upc: stockItem.productData?.upc || '',
                    reference: stockItem.productData?.reference || '',
                    mpn: stockItem.productData?.mpn || '',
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

        appendStockReport(stockItem, produit, quantiteRetiree);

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
    loadCategorie();
    console.log('categorie: ' , categories);
});
</script>

<template>
    <div v-if="!rapport">

        <Loading v-if="loading" message="Chargement des stocks..." />
        <Warning :warning="warning" v-if="warning" />
        <!-- <Error :error="error" v-if="error" /> -->

        limite ajout: <input type="number" name="quantite" v-model="limite">
        remove:  <select name="categorie" id="" v-model="selected_categorie">
            <option v-for="categorie in categories" :value="categorie"> {{ categorie.getName() }} </option>
        </select>

        add: <select name="categorie2" id="" v-model="selected_categorie_add">
            <option v-for="categorie in categories" :value="categorie"> {{ categorie.getName() }} </option>
        </select>

        remove: <input type="number" name="quantite" v-model="quantite">
        add: <input type="number" name="quantite" v-model="quantite_add">

        <button @click="RemoveStock()">valider</button>

    </div>
    <div v-else>
        <Rapport v-model="rapport"/>
    </div>
</template>