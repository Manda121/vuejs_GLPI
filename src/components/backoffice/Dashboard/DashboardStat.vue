<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import axios from 'axios';
import { XMLParser } from 'fast-xml-parser';
import Loading from '@/components/inc/Loading.vue';
import Error from '@/components/inc/Error.vue';
import Warning from '@/components/inc/Warning.vue';

const loading = ref(false);
const error = ref(null);
const warning = ref(null);

const paid_state = ref([2, 3, 4, 5, 9, 11]);
const total_commande = ref(0);
const orders = ref([]);
const profitByCategory = ref([]);
const profitLoading = ref(false);
const totalAchatHt = ref(0);

// Variables réactives pour stocker les critères de filtrage
const jour_courant = ref(''); // Par défaut : aujourd'hui
const jour_min = ref('');
const jour_max = ref('');

// Variables temporaires pour lier les inputs de l'interface
const input_jour = ref('');
const input_min = ref('');
const input_max = ref('');

const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    parseTagValue: true,
    trimValues: true
});
const api = axios.create({
    baseURL: '/api',
    headers: { 'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':') }
});

const orderDetailsCache = ref({});
const productCategoryCache = ref({});
const categoryNameCache = ref({});

const normalizeId = (value) => {
    if (value == null) return '';
    if (typeof value === 'object') {
        return String(value['#text'] || value.id || '');
    }
    return String(value);
};

const parseNumber = (value) => {
    const num = parseFloat(value);
    return Number.isNaN(num) ? 0 : num;
};

const getCategoryIdForProduct = async (productId) => {
    if (productCategoryCache.value[productId]) return productCategoryCache.value[productId];

    const response = await api.get(`/products/${productId}`, { params: { display: 'full' } });
    const product = parser.parse(response.data)?.prestashop?.product;
    const categoryId = normalizeId(product?.id_category_default);
    productCategoryCache.value[productId] = categoryId || '0';
    return productCategoryCache.value[productId];
};

const getCategoryName = async (categoryId) => {
    if (!categoryId || categoryId === '0') return 'Sans categorie';
    if (categoryNameCache.value[categoryId]) return categoryNameCache.value[categoryId];

    const response = await api.get(`/categories/${categoryId}`, { params: { display: 'full' } });
    const category = parser.parse(response.data)?.prestashop?.category;
    const nameNode = category?.name?.language;

    let label = 'Sans categorie';
    if (Array.isArray(nameNode)) {
        label = typeof nameNode[0] === 'object' ? nameNode[0]['#text'] : nameNode[0];
    } else if (nameNode) {
        label = typeof nameNode === 'object' ? nameNode['#text'] : nameNode;
    }

    categoryNameCache.value[categoryId] = label || 'Sans categorie';
    return categoryNameCache.value[categoryId];
};

const getOrderDetails = async (orderId) => {
    if (orderDetailsCache.value[orderId]) return orderDetailsCache.value[orderId];

    const response = await api.get('/order_details', {
        params: { 'filter[id_order]': `[${orderId}]`, display: 'full' }
    });

    const raw = parser.parse(response.data)?.prestashop?.order_details?.order_detail;
    const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
    orderDetailsCache.value[orderId] = list;
    return list;
};

const fetchOrders = async () => {
    loading.value = true;
    error.value = null;
    warning.value = null;
    orders.value = [];

    try {
        const response = await api.get('/orders', {
            params: { 'display': 'full' }
        });

        const jsonObj = parser.parse(response.data);
        const rawData = jsonObj?.prestashop?.orders?.order;
        const data = Array.isArray(rawData) ? rawData : rawData ? [rawData] : [];

        // On stocke TOUTES les commandes valides dans notre tableau de référence
        const validOrders = [];
        for (const order of data) {
            const currentStateId = parseInt(normalizeId(order.current_state), 10);
            order.current_state = currentStateId;
            if (paid_state.value.includes(currentStateId)) {
                validOrders.push(order);
            }
            total_commande.value++;
        }

        orders.value = validOrders;

        if (orders.value.length === 0) {
            warning.value = "Aucune commande valide trouvée.";
        }

    } catch (err) {
        error.value = "Erreur lors de la récupération de vos commandes.";
        console.error(err);
    } finally {
        loading.value = false;
    }
};

// --- LOGIQUE DES FILTRES SANS REFAIRE D'APPEL API ---

// 1. Filtrage dynamique des commandes
const ordersFiltrees = computed(() => {
    return orders.value.filter(order => {
        // Extraction de la date de la commande (Format YYYY-MM-DD)
        const dateCommande = order.date_add ? order.date_add.split(' ')[0] : '';

        // Mode A : Filtrage par jour précis
        if (jour_courant.value) {
            return dateCommande === jour_courant.value;
        }

        // Mode B : Filtrage par intervalle (min / max optionnels)
        if (jour_min.value && dateCommande < jour_min.value) return false;
        if (jour_max.value && dateCommande > jour_max.value) return false;

        return true;
    });
});

// 2. Calcul des indicateurs du Dashboard basés sur les commandes filtrées
const statistiques = computed(() => {
    let totalCommande = 0;
    let totalHt = 0;
    let totalTtc = 0;

    ordersFiltrees.value.forEach(order => {
        totalCommande++;
        totalHt += parseFloat(order.total_paid_tax_excl) || 0;
        totalTtc += parseFloat(order.total_paid_tax_incl) || 0;
    });

    return {
        nb_commande: totalCommande,
        vente_ht: totalHt,
        vente_ttc: totalTtc
    };
});

const calculerBeneficeParCategorie = async () => {
    profitLoading.value = true;
    profitByCategory.value = [];
    totalAchatHt.value = 0;

    try {
        const totals = {};

        for (const order of ordersFiltrees.value) {
            const orderId = normalizeId(order.id);
            if (!orderId) continue;

            const details = await getOrderDetails(orderId);
            for (const detail of details) {
                const productId = normalizeId(detail.product_id || detail.id_product);
                if (!productId) continue;

                const qty = parseNumber(detail.product_quantity || detail.product_quantity_reinjected || 0);
                const priceHt = parseNumber(detail.product_price || 0);
                const costHt = parseNumber(detail.original_wholesale_price || 0);

                const categoryId = await getCategoryIdForProduct(productId);
                const label = await getCategoryName(categoryId);

                if (!totals[label]) {
                    totals[label] = { category: label, revenue: 0, cost: 0, profit: 0 };
                }

                totals[label].revenue += priceHt * qty;
                totals[label].cost += costHt * qty;
                totals[label].profit += (priceHt - costHt) * qty;

                totalAchatHt.value += costHt * qty;
            }
        }

        profitByCategory.value = Object.values(totals).sort((a, b) => b.profit - a.profit);
    } catch (err) {
        console.error('Erreur calcul benefice categorie:', err);
    } finally {
        profitLoading.value = false;
    }
};

// Actions au clic sur les boutons pour appliquer les filtres
function searchDate() {
    jour_min.value = '';
    jour_max.value = '';
    jour_courant.value = input_jour.value;
}

function searchIntervalle() {
    jour_courant.value = '';
    jour_min.value = input_min.value;
    jour_max.value = input_max.value;
}

// Fonction utilitaire pour tout réinitialiser et voir le "Total Général"
function clearFilters() {
    jour_courant.value = '';
    jour_min.value = '';
    jour_max.value = '';
    input_jour.value = '';
    input_min.value = '';
    input_max.value = '';
}

onMounted(fetchOrders);

watch(ordersFiltrees, () => {
    calculerBeneficeParCategorie();
}, { immediate: true });
</script>

<template>
    <div class="orders-container">
        <div>
            <input type="date" v-model="input_jour">
            <button @click="searchDate">Rechercher par jour</button>
        </div>

        <div>
            <input type="date" v-model="input_min" placeholder="Date min">
            <input type="date" v-model="input_max" placeholder="Date max">
            <button @click="searchIntervalle">Recherche par intervalle</button>
            <button @click="clearFilters">Total général (Tout)</button>
        </div>

        <Loading v-if="loading" message="Mise à jour du tableau de bord..." />
        <Warning :warning="warning" v-if="warning" />
        <Error :error="error" v-if="error" />

        <div v-if="!loading">
            <h3>DASHBOARD</h3>
            
            <p v-if="jour_courant">Période : Journée du {{ jour_courant }}</p>
            <p v-else-if="jour_min || jour_max">
                Période : Du {{ jour_min || 'Début' }} au {{ jour_max || 'Fin' }}
            </p>
            <p v-else>Période : Total général</p>

            <div>
                <h2>Nombre de commandes payee et livree</h2>
                <p>{{ statistiques.nb_commande }}</p>
            </div>
            
            <div>
                <h2>Nombre total de commandes</h2>
                <p>{{ total_commande }}</p>
            </div>
            
            <div>
                <h2>Vente totale HT</h2>
                <p>{{ statistiques.vente_ht.toFixed(2) }} €</p>
            </div>

            <div>
                <h2>Vente totale TTC</h2>
                <p>{{ statistiques.vente_ttc.toFixed(2) }} €</p>
            </div>

            <div>
                <h2>Montant total d'achat HT</h2>
                <p>{{ totalAchatHt.toFixed(2) }} €</p>
            </div>
            <br>
            <div>
                <h2>Benefice par categorie</h2>
                <p v-if="profitLoading">Chargement du benefice...</p>
                <p v-else-if="profitByCategory.length === 0">Aucune donnee disponible.</p>
                <table v-else>
                    <thead>
                        <tr>
                            <th>Categorie</th>
                            <th>Vente HT</th>
                            <th>Achat HT</th>
                            <th>Benefice</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="row in profitByCategory" :key="row.category">
                            <td>{{ row.category }}</td>
                            <td>{{ row.revenue.toFixed(2) }} €</td>
                            <td>{{ row.cost.toFixed(2) }} €</td>
                            <td>{{ row.profit.toFixed(2) }} €</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</template>
