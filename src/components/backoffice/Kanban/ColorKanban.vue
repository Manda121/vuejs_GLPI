<!-- src/views/KanbanSettings.vue -->
<!-- Page de paramètres : choisir la langue affichée + modifier les couleurs des colonnes kanban -->

<script setup>
import { ref, onMounted } from 'vue'
import { KanbanSqlite }     from '@/models/Sqlite/KanbanSqlite.js'
import { LangueSqlite }     from '@/models/Sqlite/LangueSqlite.js'
import { TraductionSqlite } from '@/models/Sqlite/TraductionSqlite.js'

// --- États réactifs ---
const langues      = ref([])   // Liste de toutes les langues disponibles
const kanbans      = ref([])   // Liste des colonnes kanban
const traductions  = ref([])   // Liste de toutes les traductions

const langueActive = ref('')   // La langue choisie (lue depuis localStorage)
const chargement   = ref(false)
const message      = ref('')   // Message de confirmation après sauvegarde

// --- Chargement initial ---
onMounted(async () => {
  chargement.value = true
  try {
    langues.value     = await LangueSqlite.getAll()
    kanbans.value     = await KanbanSqlite.getAll()
    traductions.value = await TraductionSqlite.getAll()

    // On lit la langue sauvegardée dans localStorage
    langueActive.value = LangueSqlite.lireLangueActive()
  } catch (err) {
    console.error('Erreur de chargement :', err)
  } finally {
    chargement.value = false
  }
})

// --- Obtenir le nom traduit d'un kanban pour l'affichage ---
function getNomKanban(idStatus) {
  return TraductionSqlite.trouverTexte(traductions.value, idStatus, langueActive.value)
}

// --- Sauvegarder la langue choisie dans le localStorage ---
function sauvegarderLangue() {
  LangueSqlite.sauvegarderLangueActive(langueActive.value)
  message.value = 'Langue sauvegardée !'
  setTimeout(() => { message.value = '' }, 2000)
}

// --- Sauvegarder la couleur d'un kanban ---
async function sauvegarderCouleur(kanban) {
  chargement.value = true
  try {
    await kanban.update()
    message.value = `Couleur de "${getNomKanban(kanban.idStatus)}" sauvegardée !`
    setTimeout(() => { message.value = '' }, 2000)
  } catch (err) {
    console.error('Erreur lors de la sauvegarde de la couleur :', err)
    message.value = 'Erreur lors de la sauvegarde.'
  } finally {
    chargement.value = false
  }
}
</script>

<template>
  <div class="settings-page">
    <h1>Paramètres du Kanban</h1>

    <!-- Message de confirmation -->
    <div v-if="message" class="message-ok">
      {{ message }}
    </div>

    <!-- Indicateur de chargement -->
    <div v-if="chargement" class="chargement">
      Chargement en cours...
    </div>

    <!-- ====================================================== -->
    <!-- SECTION 1 : Choix de la langue                         -->
    <!-- ====================================================== -->
    <section class="section-bloc">
      <h2>Langue d'affichage</h2>
      <p class="description">
        Choisissez la langue utilisée pour les titres des colonnes du Kanban.
        Ce choix est sauvegardé sur votre navigateur.
      </p>

      <div class="ligne-langue">
        <label for="choix-langue">Langue :</label>
        <select id="choix-langue" v-model="langueActive">
          <option v-for="langue in langues" :key="langue.id" :value="langue.id">
            {{ langue.nomLangue }}
          </option>
        </select>
        <button @click="sauvegarderLangue" :disabled="chargement">
          Sauvegarder
        </button>
      </div>
    </section>

    <!-- ====================================================== -->
    <!-- SECTION 2 : Couleurs des colonnes                      -->
    <!-- ====================================================== -->
    <section class="section-bloc">
      <h2>Couleurs des colonnes</h2>
      <p class="description">
        Choisissez la couleur de fond de chaque colonne du Kanban.
      </p>

      <div class="liste-kanbans">
        <!-- On affiche une ligne par colonne kanban -->
        <div
          v-for="kanban in kanbans"
          :key="kanban.idStatus"
          class="ligne-kanban"
          :style="{ backgroundColor: kanban.couleurFond }"
        >
          <!-- Nom de la colonne (dans la langue active) -->
          <span class="nom-colonne">
            {{ getNomKanban(kanban.idStatus) }}
          </span>

          <!-- Sélecteur de couleur -->
          <input
            type="color"
            v-model="kanban.couleurFond"
            title="Choisir une couleur"
          />

          <!-- Affichage du code couleur -->
          <span class="code-couleur">{{ kanban.couleurFond }}</span>

          <!-- Bouton sauvegarder -->
          <button @click="sauvegarderCouleur(kanban)" :disabled="chargement">
            Sauvegarder
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.settings-page {
  max-width: 700px;
  margin: 2rem auto;
  padding: 1rem;
  font-family: sans-serif;
}

h1 {
  font-size: 1.6rem;
  margin-bottom: 1.5rem;
}

h2 {
  font-size: 1.2rem;
  margin-bottom: 0.5rem;
}

.description {
  color: #666;
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

/* Bloc de section avec bordure */
.section-bloc {
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 1.5rem;
  margin-bottom: 2rem;
}

/* Message de confirmation vert */
.message-ok {
  background: #d4edda;
  color: #155724;
  border: 1px solid #c3e6cb;
  border-radius: 4px;
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
}

/* Indicateur de chargement */
.chargement {
  color: #888;
  margin-bottom: 1rem;
  font-style: italic;
}

/* Ligne du sélecteur de langue */
.ligne-langue {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.ligne-langue label {
  font-weight: bold;
  white-space: nowrap;
}

.ligne-langue select {
  padding: 0.4rem 0.6rem;
  font-size: 1rem;
  border: 1px solid #ccc;
  border-radius: 4px;
}

/* Liste des colonnes kanban */
.liste-kanbans {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

/* Ligne d'une colonne kanban */
.ligne-kanban {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1rem;
  border-radius: 6px;
  border: 1px solid #ccc;
  transition: background-color 0.3s ease;
}

.nom-colonne {
  flex: 1;
  font-weight: bold;
}

.code-couleur {
  font-size: 0.85rem;
  color: #444;
  font-family: monospace;
  min-width: 70px;
}

/* Boutons */
button {
  padding: 0.4rem 0.9rem;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
}

button:hover:not(:disabled) {
  background-color: #0056b3;
}

button:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}
</style>