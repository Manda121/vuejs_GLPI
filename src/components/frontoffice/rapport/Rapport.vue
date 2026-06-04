<script setup>
import { ref } from 'vue';

const stockItems = ref([]);
const stockItemsadd = ref([]);

const rapport = defineModel();

const desc = ref(false);

const quantite = localStorage.getItem('quantite');
const quantiteadd = localStorage.getItem('quantiteadd');

const sumremove = ref(0);
const sumadd = ref(0);

const getStockItems = () => {
    const raw = localStorage.getItem('stock_remove_report');
    stockItems.value = raw ? JSON.parse(raw) : [];

    for(let i = 0; i < stockItems.value.length; i++){
        sumremove.value += stockItems.value[i].quantite_retiree;
    }
};

const getStockItemsadd = () => {
    const raw = localStorage.getItem('stock_add_report');
    stockItemsadd.value = raw ? JSON.parse(raw) : [];

    for(let i = 0; i < stockItemsadd.value.length; i++){
        sumadd.value += stockItemsadd.value[i].quantite_retiree;
    }
};

getStockItems();
getStockItemsadd();

const Retour = () => {
    localStorage.removeItem('stock_remove_report');
    localStorage.removeItem('stock_add_report');
    localStorage.removeItem('quantite');
    localStorage.removeItem('quantiteadd');
    rapport.value = false;
    desc.value = false;
};
</script>

<template>
    <div v-if="rapport">
        <button @click="Retour()">Retour</button>
        <div v-if="!desc">
            <button @click="desc = true">detail</button>
            <h1>
                sum remove: {{ sumremove }}
                <p>quantite removed: {{ quantite }}</p>
            </h1>
            <h1>
                sum add: {{ sumadd }}
                <p>quantite added: {{  quantiteadd }}</p>
            </h1>
        </div>
        <div v-if="desc">
            <button @click="desc = false">sum</button>
            <h1>remove</h1>
            <table>
                <thead>
                    <tr>
                        <th>ID Produit</th>
                        <th>ID Produit Attribut</th>
                        <th>Nom Produit</th>
                        <th>Quantité</th>
                        <th>Quantité retirée</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="stockItem in stockItems" :key="stockItem.id">
                        <td>{{ stockItem.id_product }}</td>
                        <td>{{ stockItem.id_product_attribute }}</td>
                        <td>{{ stockItem.nom_produit }}</td>
                        <td>{{ quantite }}</td>
                        <td>{{ stockItem.quantite_retiree }}</td>
                        <td>{{ stockItem.date }}</td>
                    </tr>
                </tbody>
            </table>
            <h1>add</h1>
            <table>
                <thead>
                    <tr>
                        <th>ID Produit</th>
                        <th>ID Produit Attribut</th>
                        <th>Nom Produit</th>
                        <th>Quantité</th>
                        <th>Quantité add</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="stockItem in stockItemsadd" :key="stockItem.id">
                        <td>{{ stockItem.id_product }}</td>
                        <td>{{ stockItem.id_product_attribute }}</td>
                        <td>{{ stockItem.nom_produit }}</td>
                        <td>{{ quantiteadd }}</td>
                        <td>{{ stockItem.quantite_retiree }}</td>
                        <td>{{ stockItem.date }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>