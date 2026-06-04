<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { XMLParser } from 'fast-xml-parser';
import Loading from '../../inc/Loading.vue';
import Warning from '../../inc/Warning.vue';
import Error from '../../inc/Error.vue';
import AddToCartForm from './AddToCartForm.vue';
import {
    getCustomerSession,
    getStoredCart,
    saveStoredCart,
    removeStoredCart
} from '@/utils/frontStorage';

const product = ref(null);
const loading = ref(true);
const warning = ref(null);
const error = ref(null);
const success = ref(null);

// Variable pour stocker la quantité restante en stock
const quantityInStock = ref(0);

const id_product = defineModel();

const optionGroups = ref([]);
const selectedOptionValueIds = ref({});
const quantity = ref(1);

// const parser = new XMLParser({
//     ignoreAttributes: false,
//     attributeNamePrefix: '@_',
//     textNodeName: '#text',
//     parseTagValue: true,
//     trimValues: true
// });

const parser = new XMLParser({
});

const api = axios.create({
    baseURL: '/api',
    headers: {
        'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':')
    }
});

const fetchDeliveryAddressId = async (customerId) => {
    if (!customerId || String(customerId) === '0') {
        return '0';
    }

    try {
        const response = await api.get('/addresses', {
            params: {
                display: 'full',
                'filter[id_customer]': customerId
            }
        });

        const jsonObj = parser.parse(response.data);
        const data = jsonObj?.prestashop?.addresses?.address;
        if (!data) {
            return '0';
        }

        const list = Array.isArray(data) ? data : [data];
        const addressId = list[0]?.id || list[0];
        return addressId ? String(addressId) : '0';
    } catch (err) {
        console.error('Erreur lors du chargement des adresses:', err);
        return '0';
    }
};

const buildCartContext = async () => {
    const session = getCustomerSession();
    const idCustomer = session?.id ? String(session.id) : '0';
    const idAddressDelivery = await fetchDeliveryAddressId(idCustomer);
    const secureKey = session?.secure_key ? String(session.secure_key) : '';

    return {
        idCustomer,
        idCurrency: '1',
        idLang: '1',
        idShop: '1',
        idShopGroup: '1',
        idAddressDelivery,
        idAddressInvoice: idAddressDelivery,
        secureKey
    };
};

const pickLangValue = (node) => {
    if (!node) return '';
    if (Array.isArray(node)) {
        for (const item of node) {
            const value = pickLangValue(item);
            if (value) return value;
        }
        return '';
    }
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (node['#text']) return node['#text'];
    if (node._text) return node._text;
    const languages = node.language;
    if (Array.isArray(languages)) {
        const fr = languages.find((lang) => String(lang.id || lang['@_id']) === '1');
        const frText = fr?.['#text'] || fr?._text || (typeof fr === 'string' ? fr : '');
        if (frText) return frText;
        for (const lang of languages) {
            const text = lang?.['#text'] || lang?._text || (typeof lang === 'string' ? lang : '');
            if (text) return text;
        }
        return '';
    }
    if (languages && typeof languages === 'object') {
        return languages['#text'] || languages._text || (typeof languages === 'string' ? languages : '') || '';
    }
    return '';
};

const normalizeToArray = (value) => {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
};

const normalizeId = (value) => {
    if (value == null) return '';
    if (typeof value === 'object') {
        return String(value['#text'] || value._text || value.id || '');
    }
    return String(value);
};

const parseNumber = (value) => {
    const parsed = parseFloat(value);
    return Number.isNaN(parsed) ? 0 : parsed;
};

const roundPrice = (value) => {
    return Math.round(parseNumber(value));
};

// Récupération de la quantité globale en stock depuis stock_availables
const fetchProductStock = async (productId) => {
    try {
        const response = await api.get('/stock_availables', {
            params: {
                display: 'full',
                'filter[id_product]': productId,
                'filter[id_product_attribute]': '0' // 0 correspond à la quantité globale du produit de base
            }
        });
        const jsonObj = parser.parse(response.data);
        const stockData = jsonObj?.prestashop?.stock_availables?.stock_available;
        
        if (stockData) {
            // fast-xml-parser peut renvoyer un tableau ou un objet direct si unique
            const stockItem = Array.isArray(stockData) ? stockData[0] : stockData;
            quantityInStock.value = parseInt(stockItem.quantity || 0, 10);
        } else {
            quantityInStock.value = 0;
        }
    } catch (err) {
        console.error('Erreur lors du chargement du stock:', err);
        quantityInStock.value = 0;
    }
};

const fetchOptionGroups = async (groupIds) => {
    if (groupIds.length === 0) {
        return {};
    }

    try {
        const resultats = {};
        for (const id of groupIds) {
            const optionId = normalizeId(id);
            if (!optionId) continue;
            const response = await api.get('/product_options/' + optionId, { 
                params: { display: 'full' } 
            });

            const data = parser.parse(response.data);
            const option = data.prestashop.product_option;

            if (option) {
                const nom = pickLangValue(option.name?.language || option.name) || pickLangValue(option.public_name?.language || option.public_name);
                const idOption = normalizeId(option.id);
                resultats[idOption] = nom;
            }
        }
        return resultats;
    } catch (err) {
        console.error('Erreur lors du chargement des noms de groupes:', err);
        return {};
    }
};

const fetchOptionValues = async (ids) => {
    if (ids.length === 0) {
        optionGroups.value = [];
        return;
    }

    try {
        const toutesLesValeurs = [];
        for (const id of ids) {
            const response = await api.get('/product_option_values/' + id, { 
                params: { display: 'full' } 
            });

            const data = parser.parse(response.data);
            const valueData = data.prestashop.product_option_value;

            if (valueData) {
                const objetValeur = {
                    id: normalizeId(valueData.id),
                    name: pickLangValue(valueData.name?.language || valueData.name),
                    groupId: normalizeId(valueData.id_attribute_group)
                };
                toutesLesValeurs.push(objetValeur);
            }
        }

        const groupIdsUniques = [];
        for (const v of toutesLesValeurs) {
            if (v.groupId && groupIdsUniques.includes(v.groupId) === false) {
                groupIdsUniques.push(v.groupId);
            }
        }

        const nomsDesGroupes = await fetchOptionGroups(groupIdsUniques);

        const structureFinale = [];
        for (const gId of groupIdsUniques) {
            const valeursDuGroupe = [];
            for (const v of toutesLesValeurs) {
                if (v.groupId === gId) {
                    valeursDuGroupe.push(v);
                }
            }

            structureFinale.push({
                id: gId,
                name: nomsDesGroupes[gId] || gId,
                values: valeursDuGroupe
            });
        }

        optionGroups.value = structureFinale;

        for (const group of optionGroups.value) {
            if (!selectedOptionValueIds.value[group.id]) {
                selectedOptionValueIds.value[group.id] = '';
            }
        }

    } catch (err) {
        console.error('Erreur lors du chargement des options:', err);
        optionGroups.value = [];
    }
};

const fetchproduct = async () => {
    loading.value = true;
    error.value = null;
    warning.value = null;
    success.value = null;
    
    try {
        const response = await api.get('/products/' + id_product.value, {
            params: { 'display': 'full' }
        });
        
        const jsonObj = parser.parse(response.data);
        console.log("Données parsées JSON:", jsonObj);

        const data = jsonObj?.prestashop?.product;

        if (!data) {
            warning.value = "Aucun produit trouvé.";
            return;
        }

        product.value = data;

        // Appel parallèle ou séquentiel pour charger la quantité en stock
        await fetchProductStock(data.id);

        const optionValueNodes = normalizeToArray(
            data?.associations?.product_option_values?.product_option_value
        );
        const optionValueIds = optionValueNodes
            .map((node) => (typeof node === 'object' ? node.id : node))
            .filter(Boolean);

        await fetchOptionValues(optionValueIds);

        console.log("Produit chargé:", product.value);

    } catch (err) {
        error.value = "Erreur lors de la récupération ou du traitement des données.";
        console.error("Détails:", err);
    } finally {
        loading.value = false;
    }
};

const buildCartXml = ({
    idCart,
    context,
    rows
}) => {
    const cartRowsXml = rows
        .map((row) => {
            return `        <cart_row>
          <id_product>${row.idProduct}</id_product>
          <id_product_attribute>${row.idProductAttribute}</id_product_attribute>
          <id_address_delivery>${row.idAddressDelivery}</id_address_delivery>
          <quantity>${row.quantity}</quantity>
        </cart_row>`;
        })
        .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<prestashop>
  <cart>
    ${idCart ? `<id>${idCart}</id>` : ''}
    <id_customer>${context.idCustomer}</id_customer>
    <id_address_delivery>${context.idAddressDelivery}</id_address_delivery>
    <id_address_invoice>${context.idAddressInvoice}</id_address_invoice>
    <id_currency>${context.idCurrency}</id_currency>
    <id_lang>${context.idLang}</id_lang>
    <id_shop_group>${context.idShopGroup}</id_shop_group>
    <id_shop>${context.idShop}</id_shop>
    <secure_key>${context.secureKey || ''}</secure_key>
    <associations>
      <cart_rows>
${cartRowsXml}
      </cart_rows>
    </associations>
  </cart>
</prestashop>`;
};

const fetchCartById = async (idCart) => {
    try {
        const response = await api.get('/carts/' + idCart, {
            params: { display: 'full' }
        });

        const jsonObj = parser.parse(response.data);
        return jsonObj?.prestashop?.cart || null;
    } catch (err) {
        console.error('Erreur lors du chargement du panier:', err);
        return null;
    }
};

const normalizeCartRows = (cart) => {
    const rows = normalizeToArray(cart?.associations?.cart_rows?.cart_row);
    return rows.map((row) => {
        return {
            idProduct: String(row?.id_product || '0'),
            idProductAttribute: String(row?.id_product_attribute || '0'),
            idAddressDelivery: String(row?.id_address_delivery || '0'),
            quantity: Number(row?.quantity || 0)
        };
    });
};

const mergeRow = (rows, newRow) => {
    const existing = rows.find((row) => {
        return (
            String(row.idProduct) === String(newRow.idProduct) &&
            String(row.idProductAttribute) === String(newRow.idProductAttribute) &&
            String(row.idAddressDelivery) === String(newRow.idAddressDelivery)
        );
    });

    if (existing) {
        existing.quantity += Number(newRow.quantity || 0);
    } else {
        rows.push(newRow);
    }
};

const findCombinationId = async () => {
    const selectedIds = Object.values(selectedOptionValueIds.value)
        .map((value) => String(value))
        .filter(Boolean);

    if (selectedIds.length === 0) {
        return '0';
    }

    const combinationNodes = normalizeToArray(
        product.value?.associations?.combinations?.combination
    );
    const combinationIds = combinationNodes
        .map((node) => (typeof node === 'object' ? node.id : node))
        .filter(Boolean);

    if (combinationIds.length === 0) {
        return null;
    }

    const selectedSet = new Set(selectedIds);

    for (const id of combinationIds) {
        const response = await api.get('/combinations/' + id, { params: { display: 'full' } });
        const data = parser.parse(response.data)?.prestashop?.combination;
        if (!data) continue;

        const valueNodes = normalizeToArray(
            data?.associations?.product_option_values?.product_option_value
        );
        const valueIds = valueNodes
            .map((node) => (typeof node === 'object' ? node.id : node))
            .filter(Boolean)
            .map((value) => String(value));

        if (valueIds.length !== selectedSet.size) {
            continue;
        }

        const matches = valueIds.every((value) => selectedSet.has(value));
        if (matches) {
            return String(data.id || id);
        }
    }

    return null;
};

const addToCart = async () => {
    error.value = null;
    warning.value = null;
    success.value = null;

    if (!product.value) {
        warning.value = 'Produit non disponible.';
        return;
    }

    const missingOption = optionGroups.value.some(
        (group) => !selectedOptionValueIds.value[group.id]
    );

    if (missingOption) {
        warning.value = 'Merci de choisir toutes les options.';
        return;
    }

    try {
        const context = await buildCartContext();
        const combinationId = await findCombinationId();

        if (optionGroups.value.length > 0 && !combinationId) {
            warning.value = 'Aucune combinaison ne correspond aux options choisies.';
            return;
        }

        const newRow = {
            idProduct: String(product.value.id),
            idProductAttribute: combinationId || '0',
            idAddressDelivery: context.idAddressDelivery,
            quantity: Number(quantity.value || 1)
        };

        const storedCart = getStoredCart();
        const storedCartId = storedCart?.idCart ? String(storedCart.idCart) : null;

        if (storedCartId) {
            const remoteCart = await fetchCartById(storedCartId);
            if (!remoteCart) {
                removeStoredCart();
            }
        }

        const activeStoredCart = getStoredCart();
        const activeCartId = activeStoredCart?.idCart ? String(activeStoredCart.idCart) : null;

        if (activeCartId) {
            const remoteCart = await fetchCartById(activeCartId);
            const rows = normalizeCartRows(remoteCart);

            mergeRow(rows, newRow);
            const itemsCount = rows.reduce((sum, row) => sum + Number(row.quantity || 0), 0);

            const xml = buildCartXml({
                idCart: activeCartId,
                context,
                rows
            });

            await api.put('/carts/' + activeCartId, xml, {
                headers: { 'Content-Type': 'application/xml' }
            });

            saveStoredCart({
                idCart: activeCartId,
                idCustomer: context.idCustomer,
                idAddressDelivery: context.idAddressDelivery,
                idAddressInvoice: context.idAddressInvoice,
                itemsCount
            });
        } else {
            const rows = [newRow];
            const xml = buildCartXml({
                idCart: null,
                context,
                rows
            });

            const response = await api.post('/carts', xml, {
                headers: { 'Content-Type': 'application/xml' }
            });

            const jsonObj = parser.parse(response.data);
            const createdCart = jsonObj?.prestashop?.cart;
            const createdId = createdCart?.id || createdCart;
            if (createdId) {
                const itemsCount = rows.reduce((sum, row) => sum + Number(row.quantity || 0), 0);
                saveStoredCart({
                    idCart: String(createdId),
                    idCustomer: context.idCustomer,
                    idAddressDelivery: context.idAddressDelivery,
                    idAddressInvoice: context.idAddressInvoice,
                    itemsCount
                });
            }
        }

        success.value = 'Produit ajoute au panier.';
        
        // Rafraîchir la valeur du stock localement après un ajout réussi si nécessaire
        await fetchProductStock(product.value.id);

    } catch (err) {
        error.value = 'Erreur lors de l\'ajout au panier.';
        console.error('Détails:', err);
    }
};

onMounted(fetchproduct);
</script>
<template>
    <div class="product-details-container">
        <div class="top-actions">
            <button class="btn-secondary" @click="$router.push('/front/produits')">← Retour aux produits</button>
            <button class="btn-cart-view" @click="$router.push('/front/paniers')">Voir le panier 🛒</button>
        </div>

        <Loading v-if="loading" message="Chargement du produit..." />

        <div v-else-if="product" class="product-layout">
            
            <div class="product-left-col">
                <div class="product-image-wrapper" v-if="product.id_default_image">
                    <img 
                        :src="`http://localhost/prestashop/api/images/products/${product.id}/${product.id_default_image}?ws_key=4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB`" 
                        alt="Image du produit"
                        class="product-img"
                    />
                </div>
                <div class="product-image-wrapper placeholder" v-else>
                    <p>Aucune image disponible</p>
                </div>
            </div>

            <div class="product-right-col">
                <span class="product-reference" v-if="product.reference">Réf : {{ product.reference }}</span>
                <h1 class="product-title">{{ pickLangValue(product.name) }}</h1>

                <div class="product-meta-row">
                    <div class="product-price">
                        {{ roundPrice(product.price).toFixed(2) }} Ar
                    </div>
                    
                    <div class="product-stock-badge">
                        <span :class="['stock-indicator', quantityInStock > 0 ? 'in-stock' : 'out-of-stock']">
                            {{ quantityInStock > 0 ? `${quantityInStock} unité(s) disponible(s)` : 'Rupture de stock' }}
                        </span>
                    </div>
                </div>

                <hr class="separator" />

                <div class="product-description" v-if="product.description_short">
                    <h3>Description</h3>
                    <div v-html="pickLangValue(product.description_short)"></div>
                </div>

                <div class="product-actions-box">
                    <AddToCartForm
                        v-model:selectedOptionValueIds="selectedOptionValueIds"
                        v-model:quantity="quantity"
                        :option-groups="optionGroups"
                        @add-to-cart="addToCart"
                        :disabled="quantityInStock <= 0"
                    />
                </div>

                <p v-if="success" class="success-txt">✓ {{ success }}</p>
                <Warning :warning="warning" v-if="warning" />
                <Error :error="error" v-if="error" />
            </div>

        </div>

        <div class="global-errors" v-if="!loading && !product">
            <Warning :warning="warning" v-if="warning" />
            <Error :error="error" v-if="error" />
        </div>
    </div>
</template>

<style scoped>
/* Conteneur principal */
.product-details-container {
    max-width: 1100px;
    margin: 0 auto;
    padding: 30px 20px;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

/* Actions du haut */
.top-actions {
    display: flex;
    justify-content: space-between;
    margin-bottom: 25px;
}

.btn-secondary {
    background: transparent;
    border: 1px solid #ccc;
    padding: 8px 16px;
    border-radius: 6px;
    cursor: pointer;
    transition: background 0.2s;
}
.btn-secondary:hover { background: #f5f5f5; }

.btn-cart-view {
    background: #222;
    color: white;
    border: none;
    padding: 8px 20px;
    border-radius: 6px;
    cursor: pointer;
    font-weight: 500;
}
.btn-cart-view:hover { background: #444; }

/* Grille principale asymétrique (2 colonnes) */
.product-layout {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 50px;
    align-items: start;
}

/* Responsive pour écrans tactiles / mobiles */
@media (max-width: 768px) {
    .product-layout {
        grid-template-columns: 1fr;
        gap: 30px;
    }
}

/* Colonne Gauche - Image */
.product-left-col {
    position: sticky;
    top: 20px;
}

.product-image-wrapper {
    background-color: #fcfcfc;
    border: 1px solid #eaeaea;
    border-radius: 12px;
    padding: 20px;
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 400px;
}

.product-img {
    max-width: 100%;
    height: auto;
    object-fit: contain;
    max-height: 500px;
}

.placeholder {
    color: #999;
    background: #f5f5f5;
}

/* Colonne Droite - Contenu */
.product-right-col {
    display: flex;
    flex-direction: column;
}

.product-reference {
    font-size: 0.85rem;
    color: #777;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 5px;
}

.product-title {
    font-size: 2rem;
    font-weight: 700;
    margin: 0 0 15px 0;
    color: #111;
}

/* Ligne prix & stock */
.product-meta-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 15px;
    margin-bottom: 20px;
}

.product-price {
    font-size: 1.75rem;
    font-weight: 600;
    color: #000;
}

/* Indicateur de stock */
.stock-indicator {
    font-size: 0.9rem;
    font-weight: 600;
    padding: 6px 12px;
    border-radius: 20px;
}

.in-stock {
    background-color: #e6f7ed;
    color: #1a7f37;
}

.out-of-stock {
    background-color: #ffebe9;
    color: #cf222e;
}

.separator {
    border: 0;
    border-top: 1px solid #eee;
    margin: 20px 0;
}

/* Zone description */
.product-description h3 {
    font-size: 1.1rem;
    margin-bottom: 10px;
    color: #333;
}

.product-description {
    font-size: 0.95rem;
    line-height: 1.6;
    color: #555;
    margin-bottom: 25px;
}

/* Encadré d'achat */
.product-actions-box {
    background: #f9f9f9;
    border: 1px solid #ededed;
    border-radius: 10px;
    padding: 20px;
    margin-bottom: 20px;
}

/* Retours utilisateurs (Succès) */
.success-txt {
    background-color: #e6f7ed;
    color: #1a7f37;
    padding: 12px;
    border-radius: 6px;
    font-weight: 500;
    margin-top: 10px;
}
</style>