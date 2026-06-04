<script setup>
import { onMounted, ref } from 'vue';
import { Product } from '@/models/Product.js';
import { Cart } from '@/models/Cart.js';
import { CartRow } from '@/models/CartRow.js';
import { useRoute } from 'vue-router';

import Loading from '../../inc/Loading.vue';
import Warning from '../../inc/Warning.vue';
import Error from '../../inc/Error.vue';

const router = useRoute();
const id_product = ref(router.params.id);

const impact_price = ref(0);

const quantity = ref(1);

const product = ref();

const loading = ref(false);
const warning = ref(null);
const error = ref(null);
const success = ref(null);

const description = ref(null);
const description_short = ref(null);

const selected_combination = ref(null);

const taxe_rate = ref(0);

const price = ref(null);

async function fetchPrice() {
    if(selected_combination.value) {
        price.value = product.value.getPriceCombination(selected_combination.value).toFixed(2);
    } else {
        price.value = product.value.getPrice().toFixed(2)
    }
}

async function Chargerproduit() {
    product.value = await Product.getById(id_product.value);
    description.value = product.value.getDescription();
    description_short.value = product.value.getDescriptionShort();

    selected_combination.value = product.value.getAssociatedCombinations()[0];

    fetchPrice();

    taxe_rate.value = await product.value.getTaxRate();
}

async function addToCart() {
    warning.value = null;
    error.value = null;
    success.value = null;

    if (!product.value) {
        warning.value = 'Produit non disponible.';
        return;
    }

    if (!quantity.value || quantity.value < 1) {
        quantity.value = 1;
    }

    try {
        const row = new CartRow({
            id_product: product.value.getId(),
            id_product_attribute: selected_combination.value ? selected_combination.value.getId() : '0',
            quantity: quantity.value
        });

        await Cart.addToCart(row);
        success.value = 'Produit ajoute au panier.';
    } catch (err) {
        error.value = 'Erreur lors de l\'ajout au panier.';
        console.error('Details:', err);
    }
}

onMounted(async () => {
    loading.value = true;
    try {
        await Chargerproduit();
    } catch (err) {
        error.value = 'erreur lors du chargement des produit: ' + err;
    } finally{
        loading.value = false;
    }
});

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
                <div class="product-image-wrapper">
                    <img :src="product.getImageUrl()" alt="Image produit" class="product-img" />
                </div>
                <!-- <div class="product-image-wrapper placeholder" v-else>
                    <p>Aucune image disponible</p>
                </div> -->
            </div>

            <div class="product-right-col">
                <span class="product-reference" v-if="product.reference">Réf : {{ product.reference }}</span>
                <h1 class="product-title">{{ product.name }}</h1>

                <ul>
                            <li v-for="cat in product.getAssociatedCategories()" :key="cat.getId()">
                                {{ cat.getName() }}
                            </li>
                        </ul>

                <div class="product-meta-row">
                    <div class="product-price">
                        <!-- {{ (product.price + impact_price).toFixed(2) }} € -->
                          <p>{{ price }} € HT</p>
                          <p>{{ (parseFloat(price) * (1 + taxe_rate / 100)).toFixed(2) }} € TTC</p>
                    </div>
                    
                    <div class="product-stock-badge">
                        <span :class="['stock-indicator', product.getStocks() > 0 ? 'in-stock' : 'out-of-stock']">
                            {{ product.getStocks() > 0 ? `${product.getStocks()} unité(s) disponible(s)` : 'Rupture de stock' }}
                        </span>
                    </div>
                </div>

                <hr class="separator" />

                <div class="product-description" v-if="description">
                    <h3>Description</h3>
                    <div>{{ description }}</div>
                </div>

                <div v-for="attribut in product.getAttributs()" :key="attribut.id">
                <label :for="'option-' + attribut.id">{{ attribut.name }}</label>
                <select :id="'option-' + attribut.id" v-model="selected_combination" required @change="fetchPrice()">
                    <option v-for="combination in product.getCombinationsParAttribut(attribut)" :key="combination.id" :value="combination">
                        {{ combination.getAssociatedProductOptionValues()[0].name}}
                    </option>
                </select>

            </div>

            <label for="quantity">Quantite</label>
            <input id="quantity" type="number" min="1" v-model.number="quantity" />

            <button type="button" @click="addToCart" :disabled="product.getStocks() <= 0">Ajouter au panier</button>

                <!-- <div class="product-actions-box">
                    <AddToCartForm
                        v-model:selectedOptionValueIds="selectedOptionValueIds"
                        v-model:quantity="quantity"
                        :option-groups="optionGroups"
                        @add-to-cart="addToCart"
                        :disabled="quantityInStock <= 0"
                    />
                </div> -->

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