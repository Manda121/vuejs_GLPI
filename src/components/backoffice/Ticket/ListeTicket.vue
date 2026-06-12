<script setup>
import { ref, onMounted } from 'vue';
import Ticket from '@/models/Assistances/Ticket';
import TicketDetails from './TicketDetails.vue';
import Loading from '@/components/inc/Loading.vue'
import Error from '@/components/inc/Error.vue'

const tickets = ref([]);
const ticket_detail = ref(null);

const loading = ref(false);
const error = ref(null);

// Dictionnaires de correspondance pour la liste
const statusLabels = {
    1: 'Nouveau',
    2: 'En cours (Assigné)',
    3: 'En cours (Planifié)',
    4: 'En attente',
    5: 'Résolu',
    6: 'Clos'
};

const priorityLabels = {
    1: 'Très basse',
    2: 'Basse',
    3: 'Moyenne',
    4: 'Haute',
    5: 'Très haute',
    6: 'Majeure'
};

const getStatusName = (status) => {
    const id = typeof status === 'object' && status !== null ? status.id : status;
    return statusLabels[id] || `Statut ${id}`;
};

const getPriorityName = (priority) => {
    const id = typeof priority === 'object' && priority !== null ? priority.id : priority;
    return priorityLabels[id] || `Priorité ${id}`;
};

async function getAllTickets() {
    try {
        loading.value = true;
        error.value = null;
        tickets.value = await Ticket.getAll(true);
    } catch (err) {
        error.value = "Erreur lors de la récupération des tickets. " + err;
        console.error("Erreur lors de la récupération des tickets :", err);
    } finally {
        loading.value = false;
    }
}

onMounted(() => {
    getAllTickets();
});
</script>

<template>
    <div>
        <TicketDetails v-if="ticket_detail" v-model="ticket_detail" />
        <Loading v-if="loading" message="Chargement en cours..." />
        <Error v-if="error" :error="error" />
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Type</th>
                    <th>Nom</th>
                    <th>Description</th>
                    <th>Statut</th>
                    <th>Priorité</th>
                    <th>Éléments</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="ticket in tickets" :key="ticket.id">
                    <td @click="ticket_detail = ticket.id">{{ ticket.id }}</td>
                    <td @click="ticket_detail = ticket.id">{{ ticket.type === 2 ? 'Demande' : 'Incident' }}</td>
                    <td @click="ticket_detail = ticket.id">{{ ticket.name }}</td>
                    <td @click="ticket_detail = ticket.id">
                        <div class="truncate-text" v-html="ticket.content"></div>
                    </td>
                    <td @click="ticket_detail = ticket.id">
                        <span>
                            {{ ticket.status_details?.name }}
                        </span>
                    </td>
                    <td @click="ticket_detail = ticket.id">{{ getPriorityName(ticket.priority) }}</td>
                    <td @click="ticket_detail = ticket.id">
                        <ul>
                            <li v-for="item in ticket.items" :key="item.id">
                                {{ item.itemtype }} (id: {{ item.items_id }})
                            </li>
                        </ul>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<style scoped>
/* Optionnel : styles pour rendre les statuts plus lisibles dans la liste */
.truncate-text {
    max-width: 200px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.badge-status {
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 0.85rem;
    font-weight: 500;
}

.status-1 {
    background: #fee2e2;
    color: #ef4444;
}

/* Nouveau */
.status-2 {
    background: #e0f2fe;
    color: #0284c7;
}

/* En cours */
.status-5 {
    background: #dcfce7;
    color: #16a34a;
}

/* Résolu */
.status-6 {
    background: #f1f5f9;
    color: #475569;
}

/* Clos */
</style>