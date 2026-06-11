<script setup>
import { ref, onMounted } from 'vue';
import api from '@/api'; // On importe notre service API Axios tout propre
import Ticket from '@/models/Assistances/Ticket';
import TicketDetails from './TicketDetails.vue';

const tickets = ref([]);

const ticket_detail = ref(null);

async function getAllTickets() {
    try {
        tickets.value = await Ticket.getAll(true);

        for (const ticket of tickets.value) {
            console.log('item: ', ticket.items);
        }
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
        <TicketDetails v-if="ticket_detail" v-model="ticket_detail" />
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
                    <td @click="ticket_detail = ticket.id">{{ ticket.id }}</td>
                    <td @click="ticket_detail = ticket.id">{{ ticket.type }}</td>
                    <td @click="ticket_detail = ticket.id">{{ ticket.name }}</td>
                    <td @click="ticket_detail = ticket.id">{{ ticket.content }}</td>
                    <td @click="ticket_detail = ticket.id">{{ ticket.status }}</td>
                    <td @click="ticket_detail = ticket.id">{{ ticket.priority }}</td>
                    <td @click="ticket_detail = ticket.id">
                        <ul>
                            <li  v-for="item in ticket.items" :key="item.id">
                                {{ item.itemtype }} (id: {{ item.items_id }} )
                            </li>
                        </ul>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</template>