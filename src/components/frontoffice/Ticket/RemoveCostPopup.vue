<!--
  AddCostPopup.vue
  Popup affiché lorsqu'un ticket est déplacé vers la colonne "Terminé".
  Permet de saisir un coût additionnel et de le persister dans l'API SQLite.
  Sans aucun CSS dans le composant (styles globaux dans theme.css).
-->
<script setup>
import { ref } from 'vue'
import { CostSqlite } from '@/models/Sqlite/CostSqlite.js'
import { MvtSqlite } from '@/models/Sqlite/MvtSqlite'
import Loading from '@/components/inc/Loading.vue'
import Error   from '@/components/inc/Error.vue'
import Ticket from '@/models/Assistances/Ticket'

// ----------------------------------------------------------------
// Props & Emits
// ----------------------------------------------------------------
const props = defineProps({
  /** Ticket GLPI complet (doit posséder un .id et un .name) */
  ticket: {
    type: Object,
    required: true
  }
})

const emit = defineEmits([
  /** Émis avec le CostSqlite créé après validation */
  'saved',
  /** Émis si l'utilisateur annule sans sauvegarder */
  'cancelled'
])

// ----------------------------------------------------------------
// État local
// ----------------------------------------------------------------
const mvtvaleur  = ref('')
const chargement = ref(false)
const erreur     = ref(null)

// ----------------------------------------------------------------
// Méthodes
// ----------------------------------------------------------------

/**
 * Valide la saisie et enregistre le coût via le modèle CostSqlite
 */
async function enregistrer() {
  const valeur = parseFloat(mvtvaleur.value) || 0;

  // if (isNaN(valeur) || valeur < 0) {
  //   erreur.value = 'Veuillez saisir un montant valide (≥ 0).'
  //   return
  // }

  chargement.value = true
  erreur.value     = null

  try {
    const nouveauCout = await MvtSqlite.Reouverture(props.ticket.id, valeur)
    emit('saved', nouveauCout)
  } catch (err) {
    console.error('[AddCostPopup] Erreur lors de la création du coût :', err)
    erreur.value = 'Impossible d\'enregistrer le coût. Vérifiez la connexion à l\'API SQLite.'
  } finally {
    chargement.value = false
  }
}

async function annulation() {
  try {
    await MvtSqlite.Annuler(props.ticket.id);
    emit('saved')
  } catch (err) {
    console.error('[AddCostPopup] Erreur lors de l\'annulation du coût :', err)
    erreur.value = 'Impossible d\'annuler le coût. Vérifiez la connexion à l\'API SQLite.'
  } finally {
    chargement.value = false
  }
}

/**
 * Annule sans sauvegarder — le ticket est quand même passé en Terminé dans GLPI
 */
function annuler() {
  emit('cancelled')
}
</script>

<template>
  <div class="modal-overlay" @click.self="annuler">

    <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="popup-titre">

      <header class="modal-entete">
        <h2 id="popup-titre" class="modal-titre">
          💰 Ajouter un coût — Ticket #{{ ticket.id }}
        </h2>
        <p class="modal-sous-titre">{{ ticket.name }}</p>
      </header>

      <Loading v-if="chargement" message="Enregistrement en cours…" />
      <Error   v-if="erreur"     :error="erreur" />

      <form class="modal-formulaire" @submit.prevent="enregistrer">

        <label for="cost-input" class="form-label">
          Montant du coût (en devise locale)
        </label>

        <input
          id="cost-input"
          v-model="mvtvaleur"
          type="number"
          min="0"
          step="0.01"
          placeholder="ex : 150.00"
          class="form-input"
          :disabled="chargement"
          autofocus
        />

        <div class="modal-actions">
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="chargement"
            @click="annuler"
          >
            Passer sans coût
          </button>

          <button
            type="submit"
            class="btn btn-primary"
            :disabled="chargement"
          >
            ✔ Reouverture
          </button>

        </div>
      </form>
      <button @click="annulation">Annulation</button>
    </div>
  </div>
</template>
