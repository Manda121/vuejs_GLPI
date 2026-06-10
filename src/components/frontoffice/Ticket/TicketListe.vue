<script setup>
import { ref, onMounted } from 'vue';
import api from '@/api'; // On importe notre service API Axios tout propre
import Ticket from '@/models/Assistances/Ticket';
import TicketDetails from '@/components/backoffice/Ticket/TicketDetails.vue';
import CreateTicket from '@/components/frontoffice/Ticket/CreateTicket.vue';

const tickets = ref([]);


const tickets_nouveau = ref([]);
const tickets_in_progress = ref([]);
const tickets_termine = ref([]);

const ticket_detail = ref(null);
const ticket_create = ref(false);

async function getAllTickets() {
    try {
        tickets.value = await Ticket.getAll(true);

        for (const ticket of tickets.value) {
            if (ticket.status == 1) {
                tickets_nouveau.value.push(ticket);
            }
            else if (ticket.status == 2 || ticket.status == 3) {
                tickets_in_progress.value.push(ticket);
            }
            else if (ticket.status == 5 || ticket.status == 6) {
                tickets_termine.value.push(ticket);
            }
        }
        // console.log('f ', tickets_nouveau.value);  
        // console.log('tickets: ', tickets.value);

        // for (const ticket of tickets.value) {
        //     console.log('item: ', ticket.items);
        // }
        // console.log('tickets: ', tickets.value);
    } catch (err) {
        console.error("Erreur lors de la récupération des tickets :", err);
    }
}

onMounted(() => {
    getAllTickets();
});

function ShowCreateTicket() {
    ticket_detail.value = null;
    ticket_create.value = true;
}

</script>

<template>
    <TicketDetails v-if="ticket_detail" v-model="ticket_detail" />
    <CreateTicket v-if="ticket_create" v-model="ticket_create" />
    <div>
        <div class="card">
            <div class="nouveau">
                <h3>Nouveau</h3>
                <ul>
                    <li v-for="ticket in tickets_nouveau" @click="ticket_detail = ticket.id">{{ ticket.name }} ({{ ticket.id }})</li>
                </ul>
                <button @click="ShowCreateTicket">ajouter</button>
            </div>
            <div class="in-progress">
                <h3>In progress</h3>
                <ul>
                    <li v-for="ticket in tickets_in_progress" @click="ticket_detail = ticket.id">{{ ticket.name }} ({{ ticket.id }})</li>
                </ul>
            </div>
            <div class="terminate">
                <h3>Terminé</h3>
                <ul>
                    <li v-for="ticket in tickets_termine" @click="ticket_detail = ticket.id">{{ ticket.name }} ({{ ticket.id }})</li>
                </ul>
            </div>
        </div>
        <!-- <table>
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
                    <td @click="ticket_detail = ticket.id">{{ ticket.status_details.name }}</td>
                    <td @click="ticket_detail = ticket.id">
                        <p v-if="ticket.priority == 1">Très basse</p>
                        <p v-if="ticket.priority == 2">Basse</p>
                        <p v-if="ticket.priority == 3">Moyenne</p>
                        <p v-if="ticket.priority == 4">Haute</p>
                        <p v-if="ticket.priority == 5">Très haute</p>
                    </td>
                    <td @click="ticket_detail = ticket.id">
                        <ul>
                            <li v-for="item in ticket.items" :key="item.id">
                                {{ item.itemtype }} (id: {{ item.items_id }} )
                            </li>
                        </ul>
                    </td>
                </tr>
            </tbody>
        </table> -->
    </div>
</template>

<style scoped>
.card {
    display: flex;
    gap: 2rem;
    margin-bottom: 2rem;
}

.nouveau, .in-progress, .terminate {
    flex: 1;
    border: 1px solid #ccc;
    padding: 1rem;
    border-radius: 5px;
}

.nouveau {
    background-color: #f9f9f9;
}

.in-progress {
    background-color: #fff9e6;
}

.terminate {
    background-color: #e6ffe6;
}
</style>