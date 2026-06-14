<!--
  AddCostPopup.vue
  Popup affiché lorsqu'un ticket est déplacé vers la colonne "Terminé".
  Permet de saisir un coût additionnel et de le persister dans l'API SQLite.
  Sans aucun CSS dans le composant (styles globaux dans theme.css).
-->
<script setup>
import { ref } from 'vue'
import { CostSqlite } from '@/models/Sqlite/CostSqlite.js'
import Loading from '@/components/inc/Loading.vue'
import Error   from '@/components/inc/Error.vue'
import ReouvertureCostPopup from './ReouvertureCostPopup.vue'
import Ticket                from '@/models/Assistances/Ticket'
import { ReouvertureSqlite } from '@/models/Sqlite/ReouvertureSqlite.js'

// ----------------------------------------------------------------
// Props & Emits
// ----------------------------------------------------------------
const ticket = defineModel();

const emit = defineEmits([
  /** Émis avec le CostSqlite créé après validation */
  'saved',
  /** Émis si l'utilisateur annule sans sauvegarder */
  'cancelled'
])

// ----------------------------------------------------------------
// État local
// ----------------------------------------------------------------
const chargement = ref(false)
const erreur     = ref(null)

// ----------------------------------------------------------------
// Méthodes
// ----------------------------------------------------------------

/**
 * Valide la saisie et enregistre le coût via le modèle CostSqlite
 */
async function annuler() {
  chargement.value = true
  erreur.value     = null

  try {
    const couts = await CostSqlite.getAll();

    console.log(couts);

    let cout = null;

    for(let i = 0; i < couts.length; i++){
      // console.log('cout id ticket: ', couts[i].id_ticket);
      // console.log('ticket id: ', ticket.value.id);
      if(couts[i].id_ticket == ticket.value.id)
      cout = couts[i];
  }
  await CostSqlite.deleteById(cout.id);

    emit('saved', 0)    

  } catch (err) {
    console.error('[RemoveCostPopup] Erreur lors de la création du coût :', err)
    erreur.value = 'Impossible d\'enregistrer le coût. Vérifiez la connexion à l\'API SQLite.'
  } finally {
    chargement.value = false
  }
}

async function annulerR() {
  chargement.value = true
  erreur.value     = null

  try {
    const couts = await ReouvertureSqlite.getAll();

    console.log(couts);

    for(let i = 0; i < couts.length; i++){
      console.log('cout id ticket: ', couts[i].id_ticket);
      console.log('ticket id: ', ticket.value.id);
      if(couts[i].id_ticket == ticket.value.id)
      await ReouvertureSqlite.deleteById(couts[i].id);
    }

    emit('saved', 0)    

  } catch (err) {
    console.error('[RemoveCostPopup] Erreur lors de la création du coût :', err)
    erreur.value = 'Impossible d\'enregistrer le coût. Vérifiez la connexion à l\'API SQLite.'
  } finally {
    chargement.value = false
  }
}

function Reouverture () {
  popup_cost_visible.value = true
  ticket_en_attente.value = ticket.value;
  // console.log('ticket a reouvrir: ', ticket_en_attente.value);
}

const popup_cost_visible = ref(false)

const ticket_en_attente  = ref(null)

const statut_en_attente  = ref(null);

async function onCostSaved() {
  popup_cost_visible.value = false
  statut_en_attente.value = localStorage.getItem('status');
  console.log(' 97 - ticket update: ',ticket_en_attente.value);
  console.log(' 97 - status update: ',statut_en_attente.value);
  // await annuler();
  if (ticket_en_attente.value && statut_en_attente.value !== null) {
    await _appliquerChangementStatut(ticket_en_attente.value, statut_en_attente.value)
  }
  ticket_en_attente.value = null
  statut_en_attente.value = null
}

async function onCostCancelled() {
  popup_cost_visible.value = false
  if (ticket_en_attente.value && statut_en_attente.value !== null) {
    await _appliquerChangementStatut(ticket_en_attente.value, statut_en_attente.value)
  }
  ticket_en_attente.value = null
  statut_en_attente.value = null
}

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

</script>

<template>
  <div>
    <h1>remove</h1>

    <ReouvertureCostPopup
    v-if="popup_cost_visible && ticket_en_attente"
    :ticket="ticket_en_attente"
    @saved="onCostSaved"
    @cancelled="onCostCancelled"
  />

    <button @click="annuler">annuler</button>
    <button @click="Reouverture">Reouverture</button>
  </div>
</template>
