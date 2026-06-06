<script setup>
import { ref, onMounted } from 'vue';
import api from '@/api'; // On importe notre service API Axios tout propre
import Ticket from '@/models/Assistances/Ticket';

const tickets = ref([]);

async function getAllTickets() {
    try {
        tickets.value = await Ticket.getAll();
        console.log('tickets: ', tickets.value);
    } catch (err) {
        console.error("Erreur lors de la récupération des tickets :", err);
    }
}

onMounted(() => {
    getAllTickets();
});

</script>

<template>
    <div>
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Type</th>
                    <th>Nom</th>
                    <th>Description</th>
                    <th>Statut</th>
                    <th>Priorité</th>
                    <th>Elements</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="ticket in tickets" :key="ticket.id">
                    <th>{{ ticket.id }}</th>
                    <th>{{ ticket.type }}</th>
                    <th>{{ ticket.name }}</th>
                    <th>{{ ticket.content }}</th>
                    <th>{{ ticket.status }}</th>
                    <th>{{ ticket.priority }}</th>
                    <th>{{ ticket.items }}</th>
                </tr>
            </tbody>
        </table>
    </div>
</template>