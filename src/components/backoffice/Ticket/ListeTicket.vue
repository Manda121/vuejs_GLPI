<script setup>
import { ref, onMounted } from 'vue';
import api from '@/api'; // On importe notre service API Axios tout propre
import Ticket from '@/models/Assistances/Ticket';
import TicketDetails from './TicketDetails.vue';

const tickets = ref([]);

const ticket_detail = ref(null);

async function getAllTickets() {
    try {
        tickets.value = await Ticket.getAll();
        // console.log('tickets: ', tickets.value);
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
                    <th @click="ticket_detail = ticket.id">{{ ticket.id }}</th>
                    <th @click="ticket_detail = ticket.id">{{ ticket.type }}</th>
                    <th @click="ticket_detail = ticket.id">{{ ticket.name }}</th>
                    <th @click="ticket_detail = ticket.id">{{ ticket.content }}</th>
                    <th @click="ticket_detail = ticket.id">{{ ticket.status }}</th>
                    <th @click="ticket_detail = ticket.id">{{ ticket.priority }}</th>
                    <th @click="ticket_detail = ticket.id" v-for="item in ticket.items" :key="item.id">
                        {{ item.itemtype }} - {{ item.items_id }}
                    </th>
                </tr>
            </tbody>
        </table>
    </div>
    <TicketDetails v-if="ticket_detail" :id_ticket="ticket_detail" />
</template>