<script setup>
import { XMLParser } from 'fast-xml-parser';
import { ref, watch } from 'vue';
import axios from 'axios';
import Loading from '../../inc/Loading.vue';
import Error from '../../inc/Error.vue';
import Warning from '../../inc/Warning.vue';

const runSignal = defineModel('runSignal');
const props = defineProps({
    showButton: { type: Boolean, default: false }
});
const emit = defineEmits(['done']);

const loading = ref(null);
const error = ref(null);
const warning = ref(null);

const stockMovements = ref([]);

const parser = new XMLParser({});

const api = axios.create({
    baseURL: '/api',
    headers: {
        'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':')
    }
});

const isRunning = ref(false);

const DeleteMvtStock = async () => {
    loading.value = 'Suppression des mouvements de stock en cours...';

    try {
        // Récupération de tous les mouvements de stock
        const response = await api.get('/stock_movements', {
            params: { display: 'full' }
        });

        const jsonObj = parser.parse(response.data);
        const data = jsonObj?.prestashop?.stock_mvts?.stock_mvt; // Structure XML Prestashop pour les mouvements

        if (!data) {
            warning.value = 'Aucun mouvement de stock trouvé.';
            return;
        }

        const listeMvts = Array.isArray(data) ? data : [data];
        stockMovements.value = listeMvts;

        // Boucle de suppression
        for (let i = 0; i < stockMovements.value.length; i++) {
            loading.value = `Suppression du mouvement de stock n°${stockMovements.value[i].id}...`;
            error.value = null;
            try {
                await api.delete('/stock_movements/' + stockMovements.value[i].id, {
                    params: { display: 'full' }
                });
            } catch (errDelete) {
                error.value = `Erreur lors de la suppression du mouvement ${stockMovements.value[i].id}. Cause: ${errDelete}`;
            }
        }
    } catch (err) {
        error.value = 'Erreur lors de la récupération ou du traitement des mouvements de stock. ' + err;
        console.error('Détails:', err);
    } finally {
        loading.value = false;
    }
};

watch(runSignal, async (newValue, oldValue) => {
    if (newValue === oldValue) return;
    if (!newValue) return;
    if (isRunning.value) return;

    isRunning.value = true;
    try {
        await DeleteMvtStock();
    } finally {
        isRunning.value = false;
        emit('done');
    }
});
</script>

<template>
    <div>
        <h2>Mouvements de Stock</h2>
        <button v-if="props.showButton" @click="DeleteMvtStock">Delete Mvts</button>
        <Loading v-if="loading" :message="loading" />
        <Error :error="error" v-if="error" />
        <Warning :warning="warning" v-if="warning" />
    </div>
</template>