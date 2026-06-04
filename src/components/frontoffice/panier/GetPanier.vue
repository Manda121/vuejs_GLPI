<script setup>
import { ref, onMounted, onUnmounted, computed, warn } from 'vue';
import Loading from '@/components/inc/Loading.vue';
import Warning from '@/components/inc/Warning.vue';
import Error from '@/components/inc/Error.vue';
import NewOrder from '../orders/NewOrder.vue';
import { Cart } from '@/models/Cart.js';
import axios from 'axios';
import { XMLParser } from 'fast-xml-parser';
import {
    getCustomerSession,
    getStoredCart,
    saveStoredCart,
    isGuestCustomer,
    canPlaceOrder,
    onFrontStorageChange
} from '@/utils/frontStorage';

const customer_session = ref(getCustomerSession());
const panier_session = ref(getStoredCart());

const commander = ref(false);

const loading = ref(false);
const error = ref(null);
const warning = ref(null);

const totalPanier = ref(0);

const panier = ref(null);

const details_produits = ref([]);

const prixLignesTTC = ref([]);

function getLineTtc(detail) {
    if (!detail) return 0;
    const combinaison = detail.getProductAttribute();
    if (!combinaison) return 0;

    const prix = prixLignesTTC.value[combinaison.getId()];
    return Number(prix || 0) * Number(detail.getQuantity() || detail.quantity || 0);
}

function isLinePriceReady(detail) {
    if (!detail) return false;
    const combinaison = detail.getProductAttribute();
    if (!combinaison) return false;
    return prixLignesTTC.value[combinaison.getId()] !== undefined;
}

function getLineHt(detail) {
    if (!detail) return 0;
    const produit = detail.getProduct();
    const combinaison = detail.getProductAttribute();
    if (!produit || !combinaison) return 0;

    const unitHt = produit.getPriceCombination(combinaison);
    return Number(unitHt || 0) * Number(detail.getQuantity() || detail.quantity || 0);
}

function recalcTotal() {
    totalPanier.value = details_produits.value.reduce((sum, detail) => {
        return sum + getLineTtc(detail);
    }, 0);
}

async function clearCart() {
    if (!panier_session.value?.idCart) return;

    loading.value = true;
    error.value = null;

    try {
        await Cart.emptyCart();
        panier.value = null;
        details_produits.value = [];
        prixLignesTTC.value = [];
        totalPanier.value = 0;
    } catch (err) {
        console.error('Erreur lors du vidage du panier :', err);
        error.value = 'Une erreur est survenue lors du vidage du panier.';
    } finally {
        loading.value = false;
    }
}

async function removeProduct(detail) {
    if (!detail) return;

    loading.value = true;
    error.value = null;

    try {
        await Cart.deleteToCart(detail);
        details_produits.value = details_produits.value.filter((item) => item !== detail);
        recalcTotal();
    } catch (err) {
        console.error('Erreur lors de la suppression du produit :', err);
        error.value = 'Une erreur est survenue lors de la suppression du produit.';
    } finally {
        loading.value = false;
    }
}

async function updateQuantity(detail) {
    if (!detail) return;

    loading.value = true;
    error.value = null;

    try {
        await Cart.updateRowQuantity(detail, detail.quantity);
        detail.setQuantity(detail.quantity);
        recalcTotal();
    } catch (err) {
        console.error('Erreur lors de la mise a jour de la quantite :', err);
        error.value = 'Une erreur est survenue lors de la mise a jour de la quantite.';
    } finally {
        loading.value = false;
    }
}

async function loadCart() {

    loading.value = true;
    totalPanier.value = 0;
    prixLignesTTC.value = [];

    try {

        if (panier_session.value) {
            panier.value = await Cart.getById(panier_session.value.idCart);

            console.log('Panier chargé depuis le stockage local :', panier.value);

            if (panier.value) {
                const lignes = panier.value.getCartRows();
                for (let i = 0; i < lignes.length; i++) {
                    const ligne = lignes[i];
                    const produit = ligne.getProduct();
                    const combinaison = ligne.getProductAttribute();

                    if (produit) {
                        const prixTTC = await produit.getPriceWithTax(combinaison);
                        console.log('Prix TTC de la ligne :', prixTTC);
                        prixLignesTTC.value[combinaison.getId()] = prixTTC;
                        totalPanier.value += prixTTC * ligne.getQuantity();
                    }
                }
            }
        } else {
            panier.value = null;
            warning.value = 'Aucun panier trouve. Votre panier est vide.';
            console.log('Aucun panier trouvé dans le stockage local.');
        }
    } catch (err) {
        console.error('Erreur lors du chargement du panier :', err);
        error.value = 'Une erreur est survenue lors du chargement de votre panier. Veuillez réessayer.';
    } finally {
        details_produits.value = panier.value ? panier.value.getCartRows() : [];
        loading.value = false;
    }
}

onMounted(() => {
    loadCart();
    
    onFrontStorageChange(() => {
        customer_session.value = getCustomerSession();
        panier_session.value = getStoredCart();
        loadCart();
        
        console.log('taxe ', prixLignesTTC);
    });
});

</script>

<template>
    <NewOrder v-if="commander" />
    <div :class="commander ? 'flou' : ''">
        <h2>Mon Panier</h2>

        <button v-if="details_produits.length" type="button" @click="clearCart">Vider le panier</button>
        <button v-if="details_produits.length" type="button" @click="commander = true">commander</button>

        <Loading v-if="loading" message="Chargement du panier..." />
        <Warning v-if="warning" :warning="warning" />
        <Error v-if="error" :error="error" />

        <table v-if="!loading && !error && details_produits.length">
            <thead>
                <tr>
                    <th>Produit</th>
                    <th>Prix</th>
                    <th>Quantite</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="detail in details_produits" :key="detail.id + '-' + detail.id_product_attribute">
                    <td>
                        <div class="product-name">
                            {{ detail.getProduct().getName() }}
                        </div>

                        <small v-if="detail.getProductAttribute()" class="combo-info">
                            Variante {{ detail.getProductAttribute().getId() }}
                        </small>
                        <div>
                            <strong>{{
                                detail.getProductAttribute().getAssociatedProductOptionValues()[0].getProductOption().getName()
                                }} :</strong> {{
                                    detail.getProductAttribute().getAssociatedProductOptionValues()[0].getName() }}
                        </div>
                    </td>
                    <td>
                        <div class="price-details">
                            <span class="final-price" v-if="isLinePriceReady(detail)">{{ getLineHt(detail).toFixed(2) }} €
                                HT</span>
                            <span class="final-price" v-else>Chargement...</span>
                            <span class="final-price">
                                {{ isLinePriceReady(detail) ?
                                    getLineTtc(detail).toFixed(2) : 'Chargement...' }} € TTC
                            </span>

                            <!-- <div v-if="produit.price_impact !== 0" class="impact-tag">
                                <small>
                                    (Base: {{ produit.price.toFixed(2) }}
                                    {{ produit.price_impact > 0 ? '+' : '' }}{{
                                        produit.price_impact.toFixed(2) }}
                                    impact)
                                </small>
                            </div> -->
                        </div>
                    </td>
                    <td>
                        <!-- <input type="number" min="1" v-model="detail.getQuantity()"> -->
                        <input type="number" min="1" v-model.number="detail.quantity" @input="recalcTotal()">
                        <button type="button" @click="updateQuantity(detail)">Mettre a jour</button>
                    </td>
                    <td>
                        <button type="button" @click="removeProduct(detail)">Supprimer</button>
                    </td>
                </tr>
            </tbody>
        </table>
        <div v-if="!loading && !error" class="panier-total">
            <strong>Total panier :</strong> {{ totalPanier.toFixed(2) }} €
        </div>

    </div>
</template>

<style scoped>
.flou {
    filter: blur(4px);
    pointer-events: none;
    user-select: none;
}
</style>