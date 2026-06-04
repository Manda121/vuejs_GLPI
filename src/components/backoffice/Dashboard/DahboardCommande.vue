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
const orders = ref([]);
const profitByCategory = ref([]);
const profitLoading = ref(false);
const totalAchatHt = ref(0);

// Variables de filtrage
const jour_courant = ref(''); 
const jour_min = ref('');
const jour_max = ref('');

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
    if (typeof value === 'object') return String(value['#text'] || value.id || '');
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
        const response = await api.get('/orders', { params: { 'display': 'full' } });
        const jsonObj = parser.parse(response.data);
        const rawData = jsonObj?.prestashop?.orders?.order;
        const data = Array.isArray(rawData) ? rawData : rawData ? [rawData] : [];

        orders.value = data.map(order => {
            order.current_state = parseInt(normalizeId(order.current_state), 10);
            return order;
        });

        if (orders.value.length === 0) {
            warning.value = "Aucune commande trouvée.";
        }
    } catch (err) {
        error.value = "Erreur lors de la récupération de vos commandes.";
        console.error(err);
    } finally {
        loading.value = false;
    }
};

const ordersFiltrees = computed(() => {
    return orders.value.filter(order => {
        const dateCommande = order.date_add ? order.date_add.split(' ')[0] : '';
        if (jour_courant.value) return dateCommande === jour_courant.value;
        if (jour_min.value && dateCommande < jour_min.value) return false;
        if (jour_max.value && dateCommande > jour_max.value) return false;
        return true;
    });
});

// STATISTIQUES GLOBALES (Toutes les commandes confondues sur la période)
const statistiquesGlobales = computed(() => {
    let totalCommande = 0;
    let totalHt = 0;
    let totalTtc = 0;

    ordersFiltrees.value.forEach(order => {
        totalCommande++;
        totalHt += parseFloat(order.total_paid_tax_excl) || 0;
        totalTtc += parseFloat(order.total_paid_tax_incl) || 0;
    });

    return { nb_total: totalCommande, montant_ht: totalHt, montant_ttc: totalTtc };
});

// STATISTIQUES PAYÉES ET LIVRÉES
const statistiquesPayeesLivrees = computed(() => {
    let totalCommande = 0;
    let totalHt = 0;
    let totalTtc = 0;

    ordersFiltrees.value.forEach(order => {
        if (paid_state.value.includes(order.current_state)) {
            totalCommande++;
            totalHt += parseFloat(order.total_paid_tax_excl) || 0;
            totalTtc += parseFloat(order.total_paid_tax_incl) || 0;
        }
    });

    return { nb_total: totalCommande, montant_ht: totalHt, montant_ttc: totalTtc };
});

// NOUVEAU : Groupement des commandes par jour pour alimenter le tableau demandé
const statistiquesParJour = computed(() => {
    const groupes = {};

    ordersFiltrees.value.forEach(order => {
        const dateCommande = order.date_add ? order.date_add.split(' ')[0] : 'Inconnue';
        const montantTtc = parseFloat(order.total_paid_tax_incl) || 0;

        if (!groupes[dateCommande]) {
            groupes[dateCommande] = { date: dateCommande, nb_commande: 0, montant: 0 };
        }

        groupes[dateCommande].nb_commande++;
        groupes[dateCommande].montant += montantTtc;
    });

    // Trie par date du plus récent au plus ancien
    return Object.values(groupes).sort((a, b) => b.date.localeCompare(a.date));
});

const ordersPourBenefice = computed(() => {
    return ordersFiltrees.value.filter(order => paid_state.value.includes(order.current_state));
});

const calculerBeneficeParCategorie = async () => {
    profitLoading.value = true;
    profitByCategory.value = [];
    totalAchatHt.value = 0;

    try {
        const totals = {};
        for (const order of ordersPourBenefice.value) {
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

function clearFilters() {
    jour_courant.value = '';
    jour_min.value = '';
    jour_max.value = '';
    input_jour.value = '';
    input_min.value = '';
    input_max.value = '';
}

onMounted(fetchOrders);

watch(ordersPourBenefice, () => {
    calculerBeneficeParCategorie();
}, { immediate: true });
</script>

<template>
    <div class="dashboard-container">
        <div class="filter-wrapper">
            <div class="filter-group">
                <input type="date" v-model="input_jour">
                <button class="btn btn-primary" @click="searchDate">Par jour</button>
            </div>
            <div class="filter-group">
                <input type="date" v-model="input_min">
                <span class="separator">à</span>
                <input type="date" v-model="input_max">
                <button class="btn btn-primary" @click="searchIntervalle">Par intervalle</button>
                <button class="btn btn-secondary" @click="clearFilters">Tout afficher</button>
            </div>
        </div>

        <Loading v-if="loading" message="Calcul des données en cours..." />
        <Warning :warning="warning" v-if="warning" />
        <Error :error="error" v-if="error" />

        <div v-if="!loading" class="dashboard-content">
            <div class="dashboard-header">
                <h2>Tableau de Bord</h2>
                <span class="badge-period" v-if="jour_courant">Journée du {{ jour_courant }}</span>
                <span class="badge-period" v-else-if="jour_min || jour_max">Du {{ jour_min || 'Début' }} au {{ jour_max || 'Fin' }}</span>
                <span class="badge-period static" v-else>Total général</span>
            </div>

            <div class="dashboard-section">
                <h3 class="section-title title-global">Global — Toutes les commandes</h3>
                <div class="kpi-grid">
                    <div class="kpi-card">
                        <div class="kpi-label">Volume total</div>
                        <div class="kpi-value">{{ statistiquesGlobales.nb_total }} cmd</div>
                    </div>
                    <div class="kpi-card">
                        <div class="kpi-label">Montant Total HT</div>
                        <div class="kpi-value text-blue">{{ statistiquesGlobales.montant_ht.toFixed(2) }} €</div>
                    </div>
                    <div class="kpi-card">
                        <div class="kpi-label">Montant Total TTC</div>
                        <div class="kpi-value text-blue">{{ statistiquesGlobales.montant_ttc.toFixed(2) }} €</div>
                    </div>
                </div>
            </div>

            <div class="dashboard-section">
                <h3 class="section-title title-success">Validées — Payées & Livrées</h3>
                <div class="kpi-grid">
                    <div class="kpi-card card-highlight">
                        <div class="kpi-label">Commandes Payées/Livrées</div>
                        <div class="kpi-value">{{ statistiquesPayeesLivrees.nb_total }} cmd</div>
                    </div>
                    <div class="kpi-card">
                        <div class="kpi-label">Chiffre d'Affaires HT</div>
                        <div class="kpi-value text-green">{{ statistiquesPayeesLivrees.montant_ht.toFixed(2) }} €</div>
                    </div>
                    <div class="kpi-card">
                        <div class="kpi-label">Chiffre d'Affaires TTC</div>
                        <div class="kpi-value text-green">{{ statistiquesPayeesLivrees.montant_ttc.toFixed(2) }} €</div>
                    </div>
                    <!-- <div class="kpi-card">
                        <div class="kpi-label">Coût d'Achat Global (HT)</div>
                        <div class="kpi-value text-muted">{{ totalAchatHt.toFixed(2) }} €</div>
                    </div> -->
                </div>
            </div>

            <div class="dashboard-section table-section">
                <h3 class="section-title title-dark">Récapitulatif de l'activité</h3>
                <div class="table-responsive">
                    <table class="summary-table">
                        <thead>
                            <tr>
                                <th>Date / Période</th>
                                <th>Nb de commande</th>
                                <th>Montant (TTC)</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="row in statistiquesParJour" :key="row.date">
                                <td>{{ row.date }}</td>
                                <td class="font-semibold">{{ row.nb_commande }}</td>
                                <td class="text-dark">{{ row.montant.toFixed(2) }} €</td>
                            </tr>
                            <tr v-if="statistiquesParJour.length === 0">
                                <td colspan="3" class="text-center text-muted">Aucune commande sur cette période</td>
                            </tr>
                            
                            <tr class="total-row">
                                <td><strong>Total général</strong></td>
                                <td><strong>{{ statistiquesGlobales.nb_total }}</strong></td>
                                <td class="text-blue"><strong>{{ statistiquesGlobales.montant_ttc.toFixed(2) }} €</strong></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    </div>
</template>

<style scoped>
.dashboard-container {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    padding: 24px;
    max-width: 1200px;
    margin: 0 auto;
    color: #333;
}

/* Filtres */
.filter-wrapper {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    background: #f8f9fa;
    padding: 16px;
    border-radius: 8px;
    margin-bottom: 24px;
    border: 1px solid #e9ecef;
}
.filter-group {
    display: flex;
    align-items: center;
    gap: 8px;
}
input[type="date"] {
    padding: 6px 12px;
    border: 1px solid #ced4da;
    border-radius: 4px;
    font-size: 14px;
}
.separator {
    color: #6c757d;
    font-size: 14px;
}
.btn {
    padding: 7px 14px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
}
.btn-primary { background-color: #0d6efd; color: white; }
.btn-primary:hover { background-color: #0b5ed7; }
.btn-secondary { background-color: #6c757d; color: white; }
.btn-secondary:hover { background-color: #5c636a; }

/* Header & Badges */
.dashboard-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 24px;
    border-bottom: 2px solid #f1f3f5;
    padding-bottom: 12px;
}
.dashboard-header h2 { margin: 0; font-size: 24px; font-weight: 600; }
.badge-period {
    background-color: #fff3cd;
    color: #856404;
    padding: 6px 12px;
    border-radius: 20px;
    font-size: 14px;
    font-weight: 500;
}
.badge-period.static { background-color: #e2e3e5; color: #383d41; }

/* Sections */
.dashboard-section {
    margin-bottom: 32px;
}
.section-title {
    font-size: 16px;
    font-weight: 600;
    margin-bottom: 14px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    padding-left: 8px;
}
.title-global { border-left: 4px solid #0d6efd; color: #495057; }
.title-success { border-left: 4px solid #198754; color: #495057; }
.title-dark { border-left: 4px solid #212529; color: #495057; }

/* Grille de cartes KPI */
.kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
}
.kpi-card {
    background: #fff;
    border: 1px solid #e9ecef;
    border-radius: 8px;
    padding: 20px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.02);
}
.card-highlight {
    background-color: #f4fbf7;
    border-color: #a3cfbb;
}
.kpi-label {
    font-size: 13px;
    color: #6c757d;
    text-transform: uppercase;
    margin-bottom: 8px;
    font-weight: 500;
}
.kpi-value {
    font-size: 22px;
    font-weight: 700;
    color: #212529;
}
.text-blue { color: #0d6efd; }
.text-green { color: #198754; }
.text-muted { color: #495057; font-size: 20px; }

/* Styles du Tableau Récapitulatif Bas */
.table-section {
    margin-top: 40px;
}
.table-responsive {
    width: 100%;
    overflow-x: auto;
    background: #fff;
    border-radius: 8px;
    border: 1px solid #dee2e6;
}
.summary-table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
    font-size: 15px;
}
.summary-table th {
    background-color: #f8f9fa;
    color: #495057;
    font-weight: 600;
    padding: 12px 16px;
    border-bottom: 2px solid #dee2e6;
}
.summary-table td {
    padding: 12px 16px;
    border-bottom: 1px solid #efefef;
    color: #555;
}
.font-semibold { font-weight: 600; }
.text-dark { color: #212529; }
.text-center { text-align: center; }

/* Style de la ligne de Total Général */
.total-row {
    background-color: #eec15321;
}
.total-row td {
    border-top: 2px solid #dee2e6;
    border-bottom: none;
    font-size: 16px;
    color: #212529;
}
</style>