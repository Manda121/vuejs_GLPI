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
import AddCostPopup  from '@/components/frontoffice/Ticket/AddCostPopup.vue'
import Loading       from '@/components/inc/Loading.vue'
import Error         from '@/components/inc/Error.vue'

import ImportMvt from './ImportMvt.vue'

import RemoveCostPopup from '@/components/frontoffice/Ticket/RemoveCostPopup.vue'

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

const is_importing = ref (false);

// --- Popup d'ajout de coût (déclenchée lors du passage en "Terminé") ---
// Ticket en attente de validation : on garde trace du ticket et du nouveau statut
const popup_cost_visible = ref(false)
const popup_cost_visible_remove = ref(false);
const ticket_en_attente  = ref(null)   // Instance de Ticket à déplacer
const statut_en_attente  = ref(null)   // Statut cible (5 ou 6)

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

  // Si le ticket est déplacé vers la colonne "Terminé" (statut 5 ou 6),
  // on suspend la mise à jour GLPI et on affiche le popup de coût
  if (nouveauStatut === 5 || nouveauStatut === 6) {
    ticket_en_attente.value  = ticket
    statut_en_attente.value  = nouveauStatut
    popup_cost_visible.value = true
    return  // On n'appelle PAS encore ticket.update() — le popup prend le relai
  }

  if(nouveauStatut === 1 || nouveauStatut === 2) {
    ticket_en_attente.value  = ticket
    // console.log('116 - ', ticket_en_attente.value);
    statut_en_attente.value  = nouveauStatut
    localStorage.setItem('status', nouveauStatut);
    popup_cost_visible_remove.value = true
    return  // On n'appelle PAS encore ticket.update() — le popup prend le relai
  }

  // Pour tous les autres statuts, mise à jour GLPI immédiate
  await _appliquerChangementStatut(ticket, nouveauStatut)
}

/**
 * Effectue réellement la mise à jour du statut dans GLPI.
 * Factorisé pour être appelé post-popup ou directement.
 * @param {Ticket} ticket
 * @param {number} nouveauStatut
 */
async function _appliquerChangementStatut(ticket, nouveauStatut) {
  chargement.value = true
  erreur.value     = false
  try {
    await ticket.update({ id: ticket.id, status: nouveauStatut })
    ticket.status = nouveauStatut
  } catch (err) {
    console.error(err)
    erreur.value = `Erreur lors du déplacement du ticket #${ticket.id}.`
    await chargerTousLesTickets()  // Annuler le déplacement visuel
  } finally {
    chargement.value = false
  }
}

/**
 * Appelé par AddCostPopup quand l'utilisateur valide (avec ou sans coût saisi).
 * Le coût est déjà enregistré dans SQLite par le popup lui-même.
 * On applique maintenant le changement de statut dans GLPI.
 */
async function onCostSaved() {
  popup_cost_visible.value = false
  if (ticket_en_attente.value && statut_en_attente.value !== null) {
    await _appliquerChangementStatut(ticket_en_attente.value, statut_en_attente.value)
  }
  ticket_en_attente.value = null
  statut_en_attente.value = null
}

/**
 * Appelé si l'utilisateur clique sur "Passer sans coût".
 * On valide quand même le changement de statut dans GLPI sans coût SQLite.
 */
async function onCostCancelled() {
  popup_cost_visible.value = false
  popup_cost_visible_remove.value = false
  if (ticket_en_attente.value && statut_en_attente.value !== null) {
    await _appliquerChangementStatut(ticket_en_attente.value, statut_en_attente.value)
  }
  ticket_en_attente.value = null
  statut_en_attente.value = null
}

// --- Ouvrir le formulaire de création de ticket ---
function ouvrirCreation() {
  ticket_detail.value = null
  ticket_create.value = true
}

async function onCostLoad(){
  await chargerTousLesTickets();
}
</script>

<template>

  <button @click="is_importing = true" v-if="!is_importing">Import csv</button>
  
  <ImportMvt v-if="is_importing" @saved="onCostLoad"/>
  <TicketDetails v-if="ticket_detail" v-model="ticket_detail" />
  <CreateTicket  v-if="ticket_create" v-model="ticket_create" />

  <AddCostPopup
    v-if="popup_cost_visible && ticket_en_attente"
    :ticket="ticket_en_attente"
    @saved="onCostSaved"
    @cancelled="onCostCancelled"
  />

  <RemoveCostPopup
    v-if="popup_cost_visible_remove && ticket_en_attente"
    :ticket="ticket_en_attente"
    @saved="onCostSaved"
    @cancelled="onCostCancelled"
  />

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