<script setup>
import { ref, onMounted, computed } from 'vue';
import { Product } from '@/models/Product.js';
import DemandePassword from '@/components/frontoffice/login/Demandepassword.vue'

import Loading from '@/components/inc/Loading.vue';
import Warning from '@/components/inc/Warning.vue';
import Error from '@/components/inc/Error.vue';

// --- ÉTATS (REACTIVE DATA) ---
const produitsDOrigine = ref([]); // Stocke la liste brute venue de PrestaShop
const produitsAffiches = ref([]);  // Stocke la liste modifiée (filtrée ou triée)

const loading = ref(true);
const warning = ref(null);
const error = ref(null);

const rechercheTexte = ref('');    // Texte tapé dans la barre de recherche
const colonneTri = ref('price');   // Colonne sélectionnée pour le tri ('price' ou 'id')
const ordreCroissant = ref(true); // true = Croissant, false = Décroissant

const demandelogin = ref(false);

// --- CHARGEMENT DES DONNÉES ---
onMounted(async () => {
    loading.value = true;
    try{
        // Récupération de tous les produits via la méthode Active Record statique
        const liste = await Product.getAll();
        produitsDOrigine.value = liste;
        produitsAffiches.value = [...liste]; // Copie de la liste pour l'affichage
        console.log(produitsAffiches.value[0].getImageUrl());
    } catch(err) {
        error.value = err;
    }
    finally {
        loading.value = false;
    }
});

// --- FONCTION : RECHERCHER / FILTRER ---
async function appliquerRecherche() {
    if (rechercheTexte.value.trim() === '') {
        // Si la barre de recherche est vide, on réaffiche tout
        produitsAffiches.value = [...produitsDOrigine.value];
    } else {
        // Utilisation de la fonction statique .filtrer() de la classe Product
        produitsAffiches.value = await Product.filtrer(
            produitsDOrigine.value,
            'name',
            rechercheTexte.value
        );
    }
}

// --- FONCTION : TRIER ---
async function appliquerTri() {
    // Utilisation de la fonction statique .trie() avec .sort() de la classe Product
    produitsAffiches.value = await Product.trie(
        produitsAffiches.value,
        colonneTri.value,
        ordreCroissant.value
    );
}

// --- FONCTION : RÉINITIALISER ---
function Reinitialiser() {
    rechercheTexte.value = '';
    produitsAffiches.value = [...produitsDOrigine.value];
}
</script>

<template>
    <div class="container">
        <h1>Gestion des Produits PrestaShop</h1>

        <button @click="demandelogin = true">remove stock</button>

        <DemandePassword v-if="demandelogin" v-model="demandelogin" />

        <div class="toolbar">
            
            <div class="search-box">
                <input v-model="rechercheTexte" type="text" placeholder="Rechercher par nom..."
                    @input="appliquerRecherche" />
                <button @click="Reinitialiser">X</button>
            </div>
            
            <div class="sort-box">
                <label>Trier par :</label>
                <select v-model="colonneTri" @change="appliquerTri">
                    <option value="price">Prix</option>
                    <option value="id">Identifiant (ID)</option>
                </select>

                <select v-model="ordreCroissant" @change="appliquerTri">
                    <option :value="true">Croissant ↑</option>
                    <option :value="false">Décroissant ↓</option>
                </select>
            </div>
        </div>

        <Loading v-if="loading" message="Chargement des produits..." />
        <Warning :warning="warning" v-if="warning" />
        <Error :error="error" v-if="error" />
        
        <div v-if="produitsAffiches.length > 0" class="products-grid">
            <div v-for="produit in produitsAffiches" :key="produit.getId()" class="product-card">
                <a :href="'/front/produits/' + produit.getId()">
                    <span>{{ produit.getBadge() }}</span>
                    <img :src="produit.getImageUrl()" alt="Image produit" class="product-img" />

                    <div class="product-info">
                        <p>Catégorie principale : {{ produit.getIdCategoryDefault().getName() }}</p>

                        <!-- <ul>
                            <li v-for="cat in produit.getAssociatedCategories()" :key="cat.getId()">
                                {{ cat.getName() }}
                            </li>
                        </ul> -->

                        <h3>{{ produit.getName() }}</h3>

                        <!-- <div>
                            Quantité disponible : <strong>{{ produit.getStocks() }}</strong> pièces
                        </div> -->

                        <div>
                            Prix : <strong>{{ produit.getPrice().toFixed(2) }} €</strong>
                        </div>

                        <!-- <span v-for="valeur in produit.getAssociatedProductOptionValues()" :key="valeur.getId()">
                            Option : {{ valeur.getName() }}
                        </span> -->
                    </div>
                </a>
            </div>
        </div>

        <div v-else class="no-product">
            
        </div>
    </div>
</template>

<style scoped>
.container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 20px;
    font-family: Arial, sans-serif;
}

h1 {
    text-align: center;
    color: #333;
}

/* Barre d'outils */
.toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background-color: #f5f5f5;
    padding: 15px;
    border-radius: 8px;
    margin-bottom: 25px;
    flex-wrap: wrap;
    gap: 15px;
}

.search-box input,
.sort-box select {
    padding: 8px 12px;
    border: 1px solid #ccc;
    border-radius: 4px;
    font-size: 14px;
}

.search-box button {
    padding: 8px 12px;
    background-color: #e0e0e0;
    border: none;
    cursor: pointer;
    margin-left: 5px;
    border-radius: 4px;
}

.sort-box {
    display: flex;
    align-items: center;
    gap: 10px;
}

/* Grille de produits */
.products-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 25px;
}

/* Carte Produit */
.product-card {
    background: #fff;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
    display: flex;
    flex-direction: column;
}

.product-img {
    width: 100%;
    height: 220px;
    object-fit: cover;
    background-color: #fafafa;
}

.product-info {
    padding: 15px;
    display: flex;
    flex-direction: column;
    flex-grow: 1;
}

.badge-id {
    font-size: 11px;
    background: #333;
    color: #fff;
    padding: 2px 6px;
    border-radius: 4px;
    align-self: flex-start;
    margin-bottom: 8px;
}

h3 {
    margin: 0 0 5px 0;
    font-size: 18px;
    color: #222;
}

.reference {
    font-size: 13px;
    color: #666;
    margin: 0 0 15px 0;
}

.price-tag {
    font-size: 20px;
    font-weight: bold;
    color: #2c3e50;
    margin-bottom: 15px;
}

/* Associations / Catégories */
.associations h4 {
    font-size: 12px;
    color: #888;
    margin: 10px 0 5px 0;
    text-transform: uppercase;
}

.tags-container {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
}

.tag-cat {
    background-color: #e1f5fe;
    color: #0288d1;
    font-size: 11px;
    padding: 3px 8px;
    border-radius: 12px;
    font-weight: bold;
}

.no-product {
    text-align: center;
    padding: 4px;
    color: #999;
    font-size: 16px;
}
</style>