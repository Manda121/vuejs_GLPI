<script setup>
import { ref, onMounted } from 'vue';
import { Global } from '@/models/Assets/Global';

const elements_total = ref([]);

const elements = ref([]);

async function getElements() {
    elements_total.value = await Global.getAll();
    elements.value = elements_total.value.filter(element => !element.is_template);
    console.log('elements: ', elements.value);
}

function filtrer(elements, attribute, value) {
    return Global.filtrer(elements, attribute, value);
}

onMounted(() => {
    getElements();
});

</script>

<template>
    <div>
        <h3>elements</h3>
        <table>
            <thead>
                <tr>
                    <th>Nom</th>
                    <th>status</th>
                    <th>type</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="element in elements" :key="element.id">
                    <td>{{ element.name }}</td>
                    <td>{{ element.getStatusName() }}</td>
                    <td>{{ element._itemtype }}</td>
                </tr>
            </tbody>
        </table>
    </div>
</template>