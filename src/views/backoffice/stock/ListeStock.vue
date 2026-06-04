<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { XMLParser } from 'fast-xml-parser';
import ListeStock from '@/components/backoffice/stock/ListeStock.vue';
import ListeMvtStock from '@/components/backoffice/stock/ListeMvtStock.vue';
import EvolutionStock from '@/components/backoffice/stock/EvolutionStock.vue';

const viewMode = ref('stock');

const loadingEvolution = ref(false);
const errorEvolution = ref(null);
const products = ref([]);
const mouvementsParProduit = ref(new Map());
const stockAvailableCache = new Map();

const parser = new XMLParser({});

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

const getProductName = (product) => {
    const nameLang = product?.name?.language;
    if (Array.isArray(nameLang)) {
        return nameLang[0] || `Produit #${product?.id || product?.['@_id'] || ''}`;
    }
    return nameLang || `Produit #${product?.id || product?.['@_id'] || ''}`;
};

const getProductIdFromStockAvailable = async (idStock) => {
    if (!idStock) return null;
    try {
        let stockData = stockAvailableCache.get(idStock);
        if (!stockData) {
            const resStock = await api.get(`/stock_availables/${idStock}`);
            stockData = parser.parse(resStock.data)?.prestashop?.stock_available;
            if (stockData) {
                stockAvailableCache.set(idStock, stockData);
            }
        }

        return stockData?.id_product ? String(stockData.id_product) : null;
    } catch (err) {
        return null;
    }
};

const fetchProducts = async () => {
    loadingEvolution.value = true;
    errorEvolution.value = null;
    products.value = [];

    try {
        const response = await api.get('/products', {
            params: { 'display': 'full' }
        });

        const root = parser.parse(response.data)?.prestashop?.products;
        const produitsRaw = normalizeToArray(root?.product);

        if (produitsRaw.length === 0) {
            return;
        }

        const list = [];
        for (const prod of produitsRaw) {
            const id = prod.id || prod['@_id'] || prod;
            if (!id) continue;
            list.push({
                id: String(id),
                name: getProductName(prod)
            });
        }

        products.value = list;
    } catch (err) {
        errorEvolution.value = 'Erreur lors du chargement des produits.';
    } finally {
        loadingEvolution.value = false;
    }
};

const fetchMouvements = async () => {
    loadingEvolution.value = true;
    errorEvolution.value = null;
    mouvementsParProduit.value = new Map();

    try {
        const response = await api.get('/stock_movements', {
            params: {
                'display': 'full',
                'sort': '[id_ASC]'
            }
        });

        const root = parser.parse(response.data)?.prestashop?.stock_mvts;
        const mvtsRaw = normalizeToArray(root?.stock_mvt);

        if (mvtsRaw.length === 0) {
            return;
        }

        const uniqueStockIds = new Set();
        for (const mvt of mvtsRaw) {
            if (mvt?.id_stock) uniqueStockIds.add(mvt.id_stock);
        }

        const stockIdList = Array.from(uniqueStockIds);
        const chunkSize = 20;
        for (let i = 0; i < stockIdList.length; i += chunkSize) {
            const chunk = stockIdList.slice(i, i + chunkSize);
            await Promise.all(
                chunk.map(async (idStock) => {
                    await getProductIdFromStockAvailable(idStock);
                })
            );
        }

        const map = new Map();
        for (const mvt of mvtsRaw) {
            const productId = await getProductIdFromStockAvailable(mvt.id_stock);
            if (!productId) continue;

            if (!map.has(productId)) map.set(productId, []);
            map.get(productId).push({
                date_add: mvt.date_add,
                physical_quantity: parseInt(mvt.physical_quantity || 0, 10),
                sign: parseInt(mvt.sign || 1, 10)
            });
        }

        mouvementsParProduit.value = map;
    } catch (err) {
        errorEvolution.value = 'Erreur lors du chargement des mouvements.';
    } finally {
        loadingEvolution.value = false;
    }
};

onMounted(async () => {
    await fetchProducts();
    await fetchMouvements();
});
</script>

<template>
    <div class="page-liste-stock">
        <button @click="viewMode = 'stock'" v-if="viewMode !== 'stock'">stock</button>
        <button @click="viewMode = 'mvt'" v-if="viewMode !== 'mvt'">mvt</button>
        <button @click="viewMode = 'evolution'" v-if="viewMode !== 'evolution'">evolution</button>

        <ListeStock v-if="viewMode === 'stock'" />
        <ListeMvtStock v-if="viewMode === 'mvt'" />
        <EvolutionStock
            v-if="viewMode === 'evolution'"
            :products="products"
            :mouvements-par-produit="mouvementsParProduit"
            :loading="loadingEvolution"
            :error="errorEvolution"
            @refresh="fetchMouvements"
        />
    </div>
</template>