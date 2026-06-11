<script setup>
import { ref, onMounted, computed } from 'vue';
import draggable from 'vuedraggable';
import Ticket from '@/models/Assistances/Ticket';
import { KanbanSqlite } from '@/models/Sqlite/KanbanSqlite';
import { LangueSqlite } from '@/models/Sqlite/LangueSqlite';
import { TraductionSqlite } from '@/models/Sqlite/TraductionSqlite';

import TicketDetails from '@/components/backoffice/Ticket/TicketDetails.vue';
import CreateTicket from '@/components/frontoffice/Ticket/CreateTicket.vue';
import Loading from '@/components/inc/Loading.vue';
import Error from '@/components/inc/Error.vue';

const loading = ref(false);
const error = ref(false);

const tickets = ref([]);
const tickets_nouveau = ref([]);
const tickets_in_progress = ref([]);
const tickets_termine = ref([]);

const ticket_detail = ref(null);
const ticket_create = ref(false);

// --- NOUVELLES VARIABLES POUR SQUALITE ---
const langues = ref([]);          // Liste de toutes les langues
const langueActive = ref('fr');   // Langue sélectionnée par défaut ('fr', 'mg', ou 'en')
const kanbans = ref([]);          // Liste de nos structures Kanban SQLite
const traductions = ref([]);       // Liste de toutes les traductions chargées

// Chargement initial des données SQLite et des tickets
async function initDonnees() {
    loading.value = true;
    error.value = false;
    try {
        // 1. Récupération des données SQLite
        langues.value = await LangueSqlite.getAll();
        kanbans.value = await KanbanSqlite.getAll();
        traductions.value = await TraductionSqlite.getAll();

        // 2. Récupération des tickets
        await getAllTickets();
    } catch (err) {
        console.error("Erreur d'initialisation :", err);
        error.value = "Impossible de charger les configurations et tickets.";
    } finally {
        loading.value = false;
    }
}

async function getAllTickets() {
    tickets.value = await Ticket.getAll(true);

    tickets_nouveau.value = [];
    tickets_in_progress.value = [];
    tickets_termine.value = [];

    for (const ticket of tickets.value) {
        if (ticket.status == 1) {
            tickets_nouveau.value.push(ticket);
        } else if (ticket.status == 2 || ticket.status == 3) {
            tickets_in_progress.value.push(ticket);
        } else if (ticket.status == 5 || ticket.status == 6) {
            tickets_termine.value.push(ticket);
        }
    }
}

// Fonction utilitaire simple pour obtenir le texte traduit et la couleur d'une colonne
// On cherche dans les données SQLite selon l'ID du Kanban (1, 2 ou 3) et la langue active
function getKanbanInfo(idStatus) {
    // 1. Trouver le kanban pour avoir sa couleur
    const kanban = kanbans.value.find(k => k.idStatus === idStatus);
    const couleur = kanban ? kanban.couleurFond : '#f4f5f7';

    // 2. Trouver la traduction correspondante à l'idStatus et la langue sélectionnée
    const trad = traductions.value.find(t => t.id.kanbanId === idStatus && t.id.langueId === langueActive.value);
    const titre = trad ? trad.nomTraduit : `Statut ${idStatus}`;

    return { titre, couleur };
}

async function onDragChange(event, newStatus) {
    if (event.added) {
        const ticket = event.added.element;
        loading.value = true;
        error.value = false;
        try {
            await ticket.update({ id: ticket.id, status: newStatus });
            ticket.status = newStatus;
        } catch (err) {
            console.error(err);
            error.value = `Erreur lors de la mise à jour du ticket #${ticket.id}.`;
            await getAllTickets();
        } finally {
            loading.value = false;
        }
    }
}

onMounted(() => {
    initDonnees(); // On lance l'initialisation globale au démarrage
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
        <div class="langue-selector">
            <label for="lang-select">Changer la langue : </label>
            <select id="lang-select" v-model="langueActive">
                <option v-for="langue in langues" :key="langue.id" :value="langue.id">
                    {{ langue.nomLangue }}
                </option>
            </select>
        </div>

        <Loading v-if="loading" message="Traitement en cours..." />
        <Error :error="error" v-if="error" />

        <div class="card" :class="{ 'is-loading': loading }">
            
            <div class="kanban-column" :style="{ backgroundColor: getKanbanInfo(1).couleur ? getKanbanInfo(1).couleur : 'blue' }">
                <h3>{{ getKanbanInfo(1).titre }} <span class="badge">{{ tickets_nouveau.length }}</span> </h3>
                
                <draggable 
                    v-model="tickets_nouveau" 
                    group="tickets" 
                    item-key="id" 
                    class="drag-zone"
                    :disabled="loading"
                    @change="onDragChange($event, 1)"
                >
                    <template #item="{ element }">
                        <div class="ticket-item" @click="ticket_detail = element.id">
                            {{ element.name }} ({{ element.id }})
                        </div>
                    </template>
                </draggable>

                <button @click="ShowCreateTicket" class="btn-add" :disabled="loading">ajouter</button>
            </div>

            <div class="kanban-column" :style="{ backgroundColor: getKanbanInfo(2).couleur ? getKanbanInfo(2).couleur : 'orange' }">
                <h3>{{ getKanbanInfo(2).titre }} <span class="badge">{{ tickets_in_progress.length }}</span> </h3>

                <draggable 
                    v-model="tickets_in_progress" 
                    group="tickets" 
                    item-key="id" 
                    class="drag-zone"
                    :disabled="loading"
                    @change="onDragChange($event, 2)"
                >
                    <template #item="{ element }">
                        <div class="ticket-item" @click="ticket_detail = element.id">
                            {{ element.name }} ({{ element.id }})
                        </div>
                    </template>
                </draggable>
            </div>

            <div class="kanban-column" :style="{ backgroundColor: getKanbanInfo(3).couleur ? getKanbanInfo(3).couleur : 'green' }">
                <h3>{{ getKanbanInfo(3).titre }} <span class="badge">{{ tickets_termine.length }}</span> </h3>

                <draggable 
                    v-model="tickets_termine" 
                    group="tickets" 
                    item-key="id" 
                    class="drag-zone"
                    :disabled="loading"
                    @change="onDragChange($event, 5)"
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

.badge {
    display: inline-block;
    background-color: #007bff;
    color: white;
    border-radius: 12px;
    padding: 0.25rem 0.75rem;
    font-size: 0.75rem;
    margin-left: 0.5rem;
}
.langue-selector {
    margin-bottom: 1.5rem;
    padding: 0.5rem;
    background: #fdfdfd;
    border-radius: 4px;
    border: 1px solid #ddd;
    display: inline-block;
}
.langue-selector select {
    padding: 0.25rem 0.5rem;
    font-size: 1rem;
    border-radius: 4px;
}

.card {
    display: flex;
    gap: 2rem;
    margin-bottom: 2rem;
    align-items: flex-start;
    transition: opacity 0.3s ease;
}

.is-loading {
    opacity: 0.6;
    pointer-events: none;
}

.kanban-column {
    flex: 1;
    border: 1px solid #ccc;
    padding: 1rem;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    /* La couleur par défaut en CSS sera écrasée par le :style dynamique du template */
    background-color: #f4f5f7; 
    transition: background-color 0.3s ease;
}

.drag-zone {
    min-height: 200px;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 1rem;
    margin-bottom: 1rem;
}

.ticket-item {
    background: white;
    padding: 0.75rem;
    border-radius: 4px;
    border: 1px solid #ddd;
    cursor: grab;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.ticket-item:hover {
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.15);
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

.btn-add:disabled {
    background-color: #ccc;
    cursor: not-allowed;
}
</style>