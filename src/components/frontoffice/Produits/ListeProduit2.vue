<script setup>
import { ref, computed } from 'vue';
import { XMLParser } from 'fast-xml-parser';
import Loading from '@/components/inc/Loading.vue';
import Warning from '@/components/inc/Warning.vue';
import Error from '@/components/inc/Error.vue';
import axios from 'axios';

import { onMounted } from 'vue';

const produitsRaw = ref([]); // Contiendra la liste brute venue de l'API
const loading = ref(true);
const warning = ref(null);
const error = ref(null);

const r_nom = ref('');
const r_categories = ref([]); 
const r_prix_min = ref('');
const r_prix_max = ref('');

// Tableau qui va stocker les vraies catégories venues de PrestaShop
const listeCategoriesPrestashop = ref([]);

// Configuration d'origine sans aucun paramètre
const parser = new XMLParser({});

const api = axios.create({
    baseURL: '/api',
    headers: {
        'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':')
    }
});

const parseNumber = (value) => {
    const parsed = parseFloat(value);
    return Number.isNaN(parsed) ? 0 : parsed;
};

// --- LOGIQUE FILTRE PRIX CÔTÉ CLIENT (COMPUTED) ---
// Ce tableau filtre automatiquement "produitsRaw" dès que r_prix_min ou r_prix_max changent
const produits = computed(() => {
    return produitsRaw.value.filter(produit => {
        const prixProduit = parseNumber(produit.price);
        const min = r_prix_min.value !== '' ? parseFloat(r_prix_min.value) : null;
        const max = r_prix_max.value !== '' ? parseFloat(r_prix_max.value) : null;

        if (min !== null && prixProduit < min) return false;
        if (max !== null && prixProduit > max) return false;
        
        return true;
    });
});

// Étape 1 : Charger dynamiquement les catégories depuis PrestaShop
const fetchCategories = async () => {
    try {
        const response = await api.get('/categories', {
            params: { 'display': 'full' }
        });
        const jsonObj = parser.parse(response.data);
        const data = jsonObj?.prestashop?.categories?.category;
        
        if (data) {
            const listeRaw = Array.isArray(data) ? data : [data];
            
            // Extraction et filtrage : on exclut les ID <= 2
            listeCategoriesPrestashop.value = listeRaw.map(cat => {
                let nameStr = '';
                if (cat.name?.language) {
                    nameStr = Array.isArray(cat.name.language) ? cat.name.language[0] : cat.name.language;
                    if (typeof nameStr === 'object') nameStr = nameStr['#text'] || '';
                }
                
                const catId = typeof cat.id === 'object' ? cat.id['#text'] : cat.id;

                return {
                    id: catId,
                    name: nameStr || `Catégorie #${catId}`
                };
            }).filter(cat => {
                const numericId = parseInt(cat.id);
                return numericId > 2;
            });
        }
    } catch (err) {
        console.error("Impossible de charger les catégories PrestaShop:", err);
    }
};

// Étape 2 : Récupérer les produits filtrés (uniquement par Nom et Catégorie via l'API)
const fetchProducts = async () => {
    loading.value = true;
    error.value = null;
    warning.value = null;
    produitsRaw.value = [];

    const queryParams = {
        'display': 'full'
    };

    // Filtre Nom (Contient le texte)
    if (r_nom.value.trim()) {
        queryParams['filter[name]'] = `%[${r_nom.value.trim()}]%`;
    }

    // Filtre Catégories multiples [id1|id2]
    if (r_categories.value.length > 0) {
        const chaineCategories = r_categories.value.join('|');
        queryParams['filter[id_category_default]'] = `[${chaineCategories}]`;
    }

    try {
        const response = await api.get('/products', {
            params: queryParams
        });

        const jsonObj = parser.parse(response.data);
        const data = jsonObj?.prestashop?.products?.product;

        if (!data) {
            warning.value = "Aucun produit trouvé.";
            return;
        }

        const listeproduits = Array.isArray(data) ? data : [data];
        
        for (const produit of listeproduits) {
            // Extraction sécurisée des valeurs en cas d'objet complexe [#text]
            const priceRaw = typeof produit.price === 'object' ? produit.price['#text'] : produit.price;
            const dateUpdRaw = typeof produit.date_upd === 'object' ? produit.date_upd['#text'] : produit.date_upd;
            const dateAdd = typeof produit.date_add === 'object' ? produit.date_add['#text'] : produit.date_add;
            
            // On ré-assigne la valeur propre pour le template HTML
            produit.price = priceRaw;

            const date_add = new Date(dateAdd);
            const date_now = new Date();

            console.log('date add:', date_add, 'date now:', date_now);

            const differenceEnMs = date_now - date_add;
            const differenceEnJours = differenceEnMs / (1000 * 60 * 60 * 24);
            console.log('diff en jours:', differenceEnJours, 'pour le produit', produit.id);
            
            if (differenceEnJours <= 1) {
                produit.desc = 'HOT';
            } else if (differenceEnJours > 1 && differenceEnJours <= 7) {
                produit.desc = 'NEW';
            } else if (differenceEnJours > 7) {
                produit.desc = '';
            }
        }
        
        // Tri par ID croissant
        listeproduits.sort((a, b) => {
            const idA = typeof a.id === 'object' ? parseInt(a.id['#text']) : parseInt(a.id);
            const idB = typeof b.id === 'object' ? parseInt(b.id['#text']) : parseInt(b.id);
            return idA - idB;
        });

        produitsRaw.value = listeproduits;

    } catch (err) {
        error.value = "Erreur lors de la récupération ou du traitement des données.";
        console.error("Détails:", err);
    } finally {
        loading.value = false;
    }
};

function reinitialiserRecherche() {
    r_nom.value = '';
    r_categories.value = [];
    r_prix_min.value = '';
    r_prix_max.value = '';
    fetchProducts();
}

// Chargement initial des catégories, puis des produits
onMounted(async () => {
    await fetchCategories();
    await fetchProducts();
});

</script>
<template>
    <div class="catalogue-container">
        <div class="search-bar">
            <input type="text" v-model="r_nom" placeholder="Rechercher par nom...">
            
            <div class="categories-checkboxes">
                <span>Catégories :</span>
                <label v-for="cat in listeCategoriesPrestashop" :key="cat.id">
                    <input type="checkbox" :value="cat.id" v-model="r_categories">
                    {{ cat.name }}
                </label>
            </div>

            <div class="price-filters">
                <input type="number" step="any" v-model="r_prix_min" placeholder="Prix Min (€)">
                <input type="number" step="any" v-model="r_prix_max" placeholder="Prix Max (€)">
            </div>

            <button @click="fetchProducts" :disabled="loading">Rechercher</button>
            <button @click="reinitialiserRecherche" :disabled="loading">X Réinitialiser</button>
        </div>

        <Loading v-if="loading" message="Chargement des produits..." />
        <Warning :warning="warning" v-if="warning" />
        <Error :error="error" v-if="error" />
        
        <div class="products-grid" v-if="produits.length">
            <div class="product-card" v-for="produit in produits" :key="typeof produit.id === 'object' ? produit.id['#text'] : produit.id">
                
                <span :class="['badge', 'badge-' + produit.desc.toLowerCase()]">
                    {{ produit.desc }}
                </span>

                <div class="product-image">
                    <a :href="'/front/produits/' + (typeof produit.id === 'object' ? produit.id['#text'] : produit.id)">
                        <img :src="`http://localhost/prestashop/api/images/products/${typeof produit.id === 'object' ? produit.id['#text'] : produit.id}/${typeof produit.id_default_image === 'object' ? produit.id_default_image['#text'] : produit.id_default_image}?ws_key=4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB`"
                            alt="Image de produit">
                    </a>
                </div>

                <div class="product-info">
                    <span class="product-id">Réf: {{ typeof produit.id === 'object' ? produit.id['#text'] : produit.id }}</span>
                    
                    <h3 class="product-name">
                        <span v-if="produit.name?.language && Array.isArray(produit.name.language)">
                            {{ typeof produit.name.language[0] === 'object' ? produit.name.language[0]['#text'] : produit.name.language[0] }}
                        </span>
                        <span v-else-if="produit.name?.language">
                            {{ typeof produit.name.language === 'object' ? produit.name.language['#text'] : produit.name.language }}
                        </span>
                    </h3>

                    <div class="product-price">
                        <div v-if="produit.associations?.specific_prices" class="promo-price">
                            <span class="old-price">{{ produit.price.toFixed(2) }} €</span>
                            <span class="promo-badge">PROMO</span>
                        </div>
                        <div v-else class="regular-price">
                            {{ produit.price.toFixed(2) }} €
                        </div>
                    </div>
                </div>

            </div>
        </div>
        
        <div class="no-results" v-else-if="!loading && produitsRaw.length > 0">
            <p>Aucun produit ne correspond à cette tranche de prix.</p>
        </div>
    </div>
</template>

<style scoped>
/* Conteneur principal */
.catalogue-container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 20px;
    font-family: sans-serif;
}

/* Grille de produits */
.products-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 20px;
    margin-top: 30px;
}

/* Carte Produit individuel */
.product-card {
    background: #fff;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    overflow: hidden;
    position: relative;
    display: flex;
    flex-direction: column;
    transition: transform 0.2s, box-shadow 0.2s;
}

.product-card:hover {
    transform: translateY(-5px);
    box-shadow: 0 10px 20px rgba(0,0,0,0.1);
}

/* Badges (HOT, NEW, OLD) */
.badge {
    position: absolute;
    top: 10px;
    left: 10px;
    padding: 4px 8px;
    font-size: 0.75rem;
    font-weight: bold;
    border-radius: 4px;
    z-index: 1;
    color: #fff;
}
.badge-hot { background-color: #ff3b30; }
.badge-new { background-color: #34c759; }
.badge-old { background-color: #8e8e93; }

/* Conteneur Image */
.product-image {
    width: 100%;
    height: 200px;
    background-color: #f9f9f9;
    display: flex;
    align-items: center;
    justify-content: center;
}

.product-image img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
}

/* Informations de la carte */
.product-info {
    padding: 15px;
    display: flex;
    flex-direction: column;
    flex-grow: 1;
}

.product-id {
    font-size: 0.8rem;
    color: #888;
    margin-bottom: 5px;
}

.product-name {
    font-size: 1rem;
    margin: 0 0 10px 0;
    color: #333;
    line-height: 1.4;
    height: 2.8em; /* Limite à deux lignes environ */
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
}

/* Style des prix */
.product-price {
    margin-top: auto;
    font-size: 1.15rem;
    font-weight: bold;
}

.regular-price {
    color: #222;
}

.promo-price {
    display: flex;
    align-items: center;
    gap: 10px;
}

.old-price {
    text-decoration: line-through;
    color: #ff3b30;
    font-size: 0.95rem;
}

.promo-badge {
    color: #34c759;
    font-size: 0.8rem;
    background: #e8f9ee;
    padding: 2px 6px;
    border-radius: 4px;
}

/* Zone aucun résultat */
.no-results {
    text-align: center;
    padding: 40px;
    color: #666;
}
</style>