<script setup>
import { ref, onMounted } from 'vue';

const elements = ref([]);
</script>

<template>
    <div>
        <table>
            <thead>
                <tr>
                    <th>Nom</th>
                    <th>type</th>
                    <th>location</th>
                </tr>
            </thead>
            <tbody>
                <tr v-if="elements">
                    <td>nom</td>
                    <td>type</td>
                    <td>location</td>
                </tr>
                <tr v-else>
                    <td>element.nom</td>
                    <td>element.type</td>
                    <td>element.location</td>
                </tr>
            </tbody>
        </table>
    </div>
</template>