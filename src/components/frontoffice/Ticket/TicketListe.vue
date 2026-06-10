<script setup>
import { ref, onMounted } from 'vue';
import draggable from 'vuedraggable'; // Import du composant de drag & drop
import api from '@/api'; 
import Ticket from '@/models/Assistances/Ticket';
import TicketDetails from '@/components/backoffice/Ticket/TicketDetails.vue';
import CreateTicket from '@/components/frontoffice/Ticket/CreateTicket.vue';

const tickets = ref([]);

// On garde tes refs pour le v-model des colonnes du Kanban
const tickets_nouveau = ref([]);
const tickets_in_progress = ref([]);
const tickets_termine = ref([]);

const ticket_detail = ref(null);
const ticket_create = ref(false);

async function getAllTickets() {
    try {
        tickets.value = await Ticket.getAll(true);

        // On vide les tableaux avant de les recharger pour éviter les doublons
        tickets_nouveau.value = [];
        tickets_in_progress.value = [];
        tickets_termine.value = [];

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
            <div class="nouveau kanban-column">
                <h3>Nouveau</h3>
                
                <draggable 
                    v-model="tickets_nouveau" 
                    group="tickets" 
                    item-key="id"
                    class="drag-zone"
                >
                    <template #item="{ element }">
                        <div class="ticket-item" @click="ticket_detail = element.id">
                            {{ element.name }} ({{ element.id }})
                        </div>
                    </template>
                </draggable>

                <button @click="ShowCreateTicket" class="btn-add">ajouter</button>
            </div>

            <div class="in-progress kanban-column">
                <h3>In progress</h3>
                
                <draggable 
                    v-model="tickets_in_progress" 
                    group="tickets" 
                    item-key="id"
                    class="drag-zone"
                >
                    <template #item="{ element }">
                        <div class="ticket-item" @click="ticket_detail = element.id">
                            {{ element.name }} ({{ element.id }})
                        </div>
                    </template>
                </draggable>
            </div>

            <div class="terminate kanban-column">
                <h3>Terminé</h3>
                
                <draggable 
                    v-model="tickets_termine" 
                    group="tickets" 
                    item-key="id"
                    class="drag-zone"
                >
                    <template #item="{ element }">
                        <div class="ticket-item" @click="ticket_detail = element.id">
                            {{ element.name }} ({{ element.id }})
                        </div>
                    </template>
                </draggable>
            </div>
        </div>
    </div>
</template>

<style scoped>
.card {
    display: flex;
    gap: 2rem;
    margin-bottom: 2rem;
    align-items: flex-start;
}

.kanban-column {
    flex: 1;
    border: 1px solid #ccc;
    padding: 1rem;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
    background-color: #f4f5f7;
}

.nouveau { background-color: #f9f9f9; }
.in-progress { background-color: #fff9e6; }
.terminate { background-color: #e6ffe6; }

/* Zone de drop pour pouvoir glisser même si la liste est vide */
.drag-zone {
    min-height: 200px;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 1rem;
    margin-bottom: 1rem;
}

/* Style des cartes de ticket */
.ticket-item {
    background: white;
    padding: 0.75rem;
    border-radius: 4px;
    border: 1px solid #ddd;
    cursor: grab;
    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    transition: transform 0.2s, box-shadow 0.2s;
}

.ticket-item:active {
    cursor: grabbing;
}

.ticket-item:hover {
    box-shadow: 0 4px 6px rgba(0,0,0,0.15);
}

.btn-add {
    width: 100%;
    padding: 0.5rem;
    background-color: #007bff;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
}

.btn-add:hover {
    background-color: #0056b3;
}
</style>