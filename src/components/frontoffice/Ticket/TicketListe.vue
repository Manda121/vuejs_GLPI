<!-- src/views/KanbanView.vue -->
<!-- Page principale du Kanban : affiche les tickets dans leurs colonnes -->
<!-- La langue et les couleurs sont lues depuis les paramètres (localStorage + API) -->

<script setup>
import { ref, onMounted }   from 'vue'
import draggable             from 'vuedraggable'
import Ticket                from '@/models/Assistances/Ticket'
import { KanbanSqlite }     from '@/models/Sqlite/KanbanSqlite.js'
import { LangueSqlite }     from '@/models/Sqlite/LangueSqlite.js'
import { TraductionSqlite } from '@/models/Sqlite/TraductionSqlite.js'

import TicketDetails from '@/components/backoffice/Ticket/TicketDetails.vue'
import CreateTicket  from '@/components/frontoffice/Ticket/CreateTicket.vue'
import Loading       from '@/components/inc/Loading.vue'
import Error         from '@/components/inc/Error.vue'

// --- États réactifs ---
const chargement = ref(false)
const erreur     = ref(false)

// Tickets répartis par colonne
const tickets_nouveau      = ref([])
const tickets_en_cours     = ref([])
const tickets_termine      = ref([])

// Fenêtres modales
const ticket_detail = ref(null)
const ticket_create = ref(false)

// Données SQLite
const kanbans      = ref([])
const traductions  = ref([])
const langueActive = ref('fr')  // Sera écrasée par la valeur du localStorage au démarrage

// --- Chargement initial ---
onMounted(async () => {
  chargement.value = true
  erreur.value     = false
  try {
    // 1. Lire la langue depuis le localStorage (sauvegardée dans KanbanSettings)
    langueActive.value = LangueSqlite.lireLangueActive()

    // 2. Charger les données SQLite
    kanbans.value     = await KanbanSqlite.getAll()
    traductions.value = await TraductionSqlite.getAll()

    // 3. Charger les tickets
    await chargerTousLesTickets()
  } catch (err) {
    console.error('Erreur d\'initialisation :', err)
    erreur.value = 'Impossible de charger les données.'
  } finally {
    chargement.value = false
  }
})

// --- Répartir les tickets dans les bonnes colonnes ---
async function chargerTousLesTickets() {
  const tousLesTickets = await Ticket.getAll(true)

  tickets_nouveau.value  = []
  tickets_en_cours.value = []
  tickets_termine.value  = []

  for (const ticket of tousLesTickets) {
    if (ticket.status === 1) {
      tickets_nouveau.value.push(ticket)
    } else if (ticket.status === 2 || ticket.status === 3) {
      tickets_en_cours.value.push(ticket)
    } else if (ticket.status === 5 || ticket.status === 6) {
      tickets_termine.value.push(ticket)
    }
  }
}

// --- Obtenir le titre et la couleur d'une colonne ---
function getInfoColonne(idStatus) {
  // Trouver la couleur de fond depuis la liste des kanbans
  const kanban   = kanbans.value.find(k => k.idStatus === idStatus)
  const couleur  = kanban ? kanban.couleurFond : '#f4f5f7'

  // Trouver le texte traduit dans la langue active
  const titre = TraductionSqlite.trouverTexte(traductions.value, idStatus, langueActive.value)

  return { titre, couleur }
}

// --- Quand on déplace un ticket dans une autre colonne ---
async function onDragChange(event, nouveauStatut) {
  if (!event.added) return  // On ne traite que les ajouts (pas les retraits)

  const ticket = event.added.element
  chargement.value = true
  erreur.value     = false

  try {
    await ticket.update({ id: ticket.id, status: nouveauStatut })
    ticket.status = nouveauStatut
  } catch (err) {
    console.error(err)
    erreur.value = `Erreur lors du déplacement du ticket #${ticket.id}.`
    await chargerTousLesTickets()  // On recharge pour annuler le déplacement visuel
  } finally {
    chargement.value = false
  }
}

// --- Ouvrir le formulaire de création de ticket ---
function ouvrirCreation() {
  ticket_detail.value = null
  ticket_create.value = true
}
</script>

<template>
  <!-- Fenêtres modales -->
  <TicketDetails v-if="ticket_detail" v-model="ticket_detail" />
  <CreateTicket  v-if="ticket_create" v-model="ticket_create" />

  <div class="kanban-page">

    <!-- Indicateurs -->
    <Loading v-if="chargement" message="Chargement en cours..." />
    <Error   v-if="erreur"    :error="erreur" />

    <!-- Colonnes du kanban -->
    <div class="kanban-grille" :class="{ 'est-en-chargement': chargement }">

      <!-- Colonne 1 : Nouveau -->
      <div
        class="kanban-colonne"
        :style="{ backgroundColor: getInfoColonne(1).couleur }"
      >
        <h3>
          {{ getInfoColonne(1).titre }}
          <span class="badge">{{ tickets_nouveau.length }}</span>
        </h3>

        <draggable
          v-model="tickets_nouveau"
          group="tickets"
          item-key="id"
          class="zone-drag"
          :disabled="chargement"
          @change="onDragChange($event, 1)"
        >
          <template #item="{ element }">
            <div class="ticket" @click="ticket_detail = element.id">
              {{ element.name }} (#{{ element.id }})
            </div>
          </template>
        </draggable>

        <button @click="ouvrirCreation" class="btn-ajouter" :disabled="chargement">
          + Ajouter un ticket
        </button>
      </div>

      <!-- Colonne 2 : En cours -->
      <div
        class="kanban-colonne"
        :style="{ backgroundColor: getInfoColonne(2).couleur }"
      >
        <h3>
          {{ getInfoColonne(2).titre }}
          <span class="badge">{{ tickets_en_cours.length }}</span>
        </h3>

        <draggable
          v-model="tickets_en_cours"
          group="tickets"
          item-key="id"
          class="zone-drag"
          :disabled="chargement"
          @change="onDragChange($event, 2)"
        >
          <template #item="{ element }">
            <div class="ticket" @click="ticket_detail = element.id">
              {{ element.name }} (#{{ element.id }})
            </div>
          </template>
        </draggable>
      </div>

      <!-- Colonne 3 : Terminé -->
      <div
        class="kanban-colonne"
        :style="{ backgroundColor: getInfoColonne(3).couleur }"
      >
        <h3>
          {{ getInfoColonne(3).titre }}
          <span class="badge">{{ tickets_termine.length }}</span>
        </h3>

        <draggable
          v-model="tickets_termine"
          group="tickets"
          item-key="id"
          class="zone-drag"
          :disabled="chargement"
          @change="onDragChange($event, 5)"
        >
          <template #item="{ element }">
            <div class="ticket" @click="ticket_detail = element.id">
              {{ element.name }} (#{{ element.id }})
            </div>
          </template>
        </draggable>
      </div>

    </div>
  </div>
</template>

<style scoped>
.kanban-page {
  padding: 1rem;
  font-family: sans-serif;
}

/* Grille des colonnes */
.kanban-grille {
  display: flex;
  gap: 1.5rem;
  align-items: flex-start;
  transition: opacity 0.3s ease;
}

/* Quand on charge, on grise tout */
.est-en-chargement {
  opacity: 0.6;
  pointer-events: none;
}

/* Une colonne */
.kanban-colonne {
  flex: 1;
  border: 1px solid #ccc;
  border-radius: 8px;
  padding: 1rem;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.06);
  transition: background-color 0.3s ease;
}

.kanban-colonne h3 {
  margin: 0 0 0.75rem 0;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

/* Badge compteur */
.badge {
  background: #007bff;
  color: white;
  border-radius: 12px;
  padding: 0.15rem 0.6rem;
  font-size: 0.75rem;
}

/* Zone où les tickets sont déposés */
.zone-drag {
  min-height: 200px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

/* Un ticket */
.ticket {
  background: white;
  padding: 0.75rem;
  border-radius: 4px;
  border: 1px solid #ddd;
  cursor: grab;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  font-size: 0.9rem;
}

.ticket:hover {
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.15);
}

/* Bouton ajouter */
.btn-ajouter {
  width: 100%;
  padding: 0.5rem;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
}

.btn-ajouter:hover:not(:disabled) {
  background-color: #0056b3;
}

.btn-ajouter:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}
</style>