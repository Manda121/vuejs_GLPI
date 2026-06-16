<script setup>
import { onMounted, ref } from 'vue';
import { MvtSqlite } from '@/models/Sqlite/MvtSqlite';
import { Global } from '@/models/Assets/Global';
import Loading from '@/components/inc/Loading.vue';

const type_detail = defineModel();

const loading = ref(null);

const liste_details = ref([]);
const liste_Item = ref([]);

async function load() {
    loading.value = true;
    liste_details.value = await MvtSqlite.getByCategorie(type_detail.value);

    for (let i = 0; i < liste_details.value.length; i++) {
        const row = liste_details.value[i];

        let item = liste_Item.value.find(x => x.id === row.id_item);

        if (!item) {
            item = await Global.getById(row.id_item);
            liste_Item.value.push(item);
        }

        liste_details.value[i].id_item = item.name;
        liste_details.value[i].date_heure = new Date(liste_details.value[i].groupe).toLocaleString();
        // liste_details.value[i].date_heure = new Date(liste_details.value[i].groupe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        
        // console.log(liste_details.value[i].date_heure)
        // console.log(liste_details.value[i].id_item);
    }
    loading.value = false;
}

onMounted(load);
</script>

<template>
    <button @click="type_detail = null">X</button>
    <Loading v-if="loading" message="Chargement en cours…" />

    <table v-else>
        <tr>
            <th>id item</th>
            <th>valeur</th>
            <th>type</th>
            <th>date</th>
        </tr>
        <tr v-for="value in liste_details" :key="value.id">
            <td>{{ value.id_item }}</td>
            <td>{{ value.valeur }}</td>
            <td>{{ value.type }}</td>
            <td>{{ value.date_heure }}</td>
        </tr>
    </table>
</template>