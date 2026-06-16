<!--
  ListeElementCouts.vue
  Affiche la liste des éléments GLPI avec, pour chacun :
    - Coût GLPI (totalCost divisé par le nombre d'éléments dans chaque ticket)
    - Coût SQLite (même règle de division)
    - Total combiné
  Toute la logique métier est dans ElementCoutResume (models).
  Aucun CSS dans ce composant.
-->
<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElementCoutResume } from '@/models/Assistances/ElementCoutResume.js'
import Loading from '@/components/inc/Loading.vue'
import Error from '@/components/inc/Error.vue'
import CostDetails from './CostDetails.vue';

const show = ref(false);

// ----------------------------------------------------------------
// États réactifs
// ----------------------------------------------------------------
const chargement = ref(false)
const erreur = ref(null)
const resumes = ref([])    // ElementCoutResume[]

// ----------------------------------------------------------------
// Filtre par nom d'élément
// ----------------------------------------------------------------
const filtreNom = ref('')

const resumesFiltres = computed(() => {
  const terme = filtreNom.value.trim().toLowerCase()
  if (!terme) return resumes.value
  return resumes.value.filter(r =>
    (r.element.name || '').toLowerCase().includes(terme)
  )
})

// ----------------------------------------------------------------
// Chargement des données via le modèle
// ----------------------------------------------------------------
async function chargerDonnees() {
  chargement.value = true
  erreur.value = null
  resumes.value = []
  try {
    resumes.value = await ElementCoutResume.getAll()

    console.log('resume ',resumes);
  } catch (err) {
    console.error('[ListeElementCouts] Erreur :', err)
    erreur.value = 'Impossible de charger les données.'
  } finally {
    chargement.value = false
  }
}

// ----------------------------------------------------------------
// Formatage monétaire
// ----------------------------------------------------------------
function formatMontant(valeur) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2
  }).format(valeur)
}

// ----------------------------------------------------------------
// Lifecycle
// ----------------------------------------------------------------
onMounted(() => chargerDonnees())
</script>

<template>
  <div>
    <h2>Éléments — Récapitulatif des coûts</h2>

    <Loading v-if="chargement" message="Chargement des éléments et des coûts…" />
    <Error v-if="erreur" :error="erreur" />
    <CostDetails v-if="show" v-model="show"/>
    <button @click="show = true">show</button>

    <template v-if="!chargement && !erreur">

      <!-- Barre de filtre -->
      <div class="flex">
        <div>
          <label for="filtre-nom-el">Nom de l'élément</label>
          <input id="filtre-nom-el" v-model="filtreNom" type="text" placeholder="Rechercher un élément…" />
        </div>
        <button @click="chargerDonnees">↺ Actualiser</button>
      </div>

      <!-- Compteur -->
      <p>
        {{ resumesFiltres.length }} élément(s) affiché(s)
        sur {{ resumes.length }} au total
      </p>
      <!-- Tableau -->
      <table>
        <thead>
          <tr>
            <th>Élément</th>
            <th>Type</th>
            <th>N° Inventaire</th>
            <th>Coût GLPI</th>
            <th>Coût SQLite</th>
            <th>Reouverture SQLite</th>
            <th>Details</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="resumesFiltres.length === 0">
            <td colspan="6">Aucun élément avec coûts trouvé.</td>
          </tr>
          <tr v-for="r in resumesFiltres" :key="`${r.element._itemtype}_${r.element.id}`" >
            <td v-if="r.total > 0">{{ r.element.name || '—' }}</td>
            <td v-if="r.total > 0">{{ r.element._itemtype || '—' }}</td>
            <td v-if="r.total > 0">{{ r.element.otherserial || '—' }}</td>
            <td v-if="r.total > 0">{{ formatMontant(r.coutGlpi) }}</td>
            <td v-if="r.total > 0">{{ formatMontant(r.coutSqlite) }}</td>
            <td v-if="r.total > 0">{{ formatMontant(r.reouvertureSqlite) }}</td>
            <td v-if="r.total > 0">{{ r.item }}</td>
            <td v-if="r.total > 0"><strong>{{ formatMontant(r.total) }}</strong></td>
          </tr>

          <tr>
            <td>Total</td>
            <td colspan="5"></td>
            <td><strong>{{ formatMontant(resumesFiltres.reduce((acc, r) => acc + r.total, 0)) }}</strong></td>
          </tr>
        </tbody>
      </table>

    </template>
  </div>
</template>
