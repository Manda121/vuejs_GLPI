<script setup>
import { ref, watch } from 'vue';
import ImportElements from '@/components/backoffice/Import/ImportElements.vue';
import ImportTickets from '@/components/backoffice/Import/ImportTickets.vue';
import ImportCosts from '@/components/backoffice/Import/ImportCosts.vue';
import ImportImage from '@/components/backoffice/Import/ImportImage.vue';

const importRunning = ref(false);

// Signaux de déclenchement pour chaque composant enfant
const runElements   = ref(0);
const runTickets    = ref(0);
const runCosts      = ref(0);
const runImages     = ref(0);

// Signaux de fin pour chaque composant enfant
const doneElements  = ref(0);
const doneTickets   = ref(0);
const doneCosts     = ref(0);
const doneImages    = ref(0);

// Succès de chaque étape
const okElements    = ref(true);
const okTickets     = ref(true);
const okCosts       = ref(true);

// Checkboxes : l'utilisateur choisit quels imports lancer
const includeElements = ref(true);
const includeTickets  = ref(true);
const includeCosts    = ref(true);
const includeImages   = ref(true);

// Attend qu'un signal "done" soit incrémenté
const waitForDone = (doneRef) =>
  new Promise((resolve) => {
    const stop = watch(doneRef, () => {
      stop();
      resolve();
    });
  });

const onElementsDone = (success) => {
  okElements.value = success === true;
  doneElements.value += 1;
};

const onTicketsDone = (success) => {
  okTickets.value = success === true;
  doneTickets.value += 1;
};

const onCostsDone = (success) => {
  okCosts.value = success === true;
  doneCosts.value += 1;
};

const onImagesDone = () => {
  doneImages.value += 1;
};

const lancerImports = async () => {
  if (importRunning.value) return;

  // Vérifier qu'au moins un import est sélectionné
  if (!includeElements.value && !includeTickets.value && !includeCosts.value && !includeImages.value) {
    return;
  }

  importRunning.value = true;

  try {
    // 1. Éléments (matériels)
    if (includeElements.value) {
      runElements.value += 1;
      await waitForDone(doneElements);
      if (!okElements.value) return;
    }

    // 2. Tickets (dépendent des éléments)
    if (includeTickets.value) {
      runTickets.value += 1;
      await waitForDone(doneTickets);
      if (!okTickets.value) return;
    }

    // 3. Coûts de tickets (dépendent des tickets)
    if (includeCosts.value) {
      runCosts.value += 1;
      await waitForDone(doneCosts);
      if (!okCosts.value) return;
    }

    // 4. Images (dépendent des éléments)
    if (includeImages.value) {
      runImages.value += 1;
      await waitForDone(doneImages);
    }
  } finally {
    importRunning.value = false;
  }
};
</script>

<template>
  <div class="import-page">
    <h1>Import de Données</h1>
    <p class="import-subtitle">Importez vos données dans GLPI à partir de fichiers CSV et ZIP</p>

    <!-- Panneau de contrôle global -->
    <div class="control-panel">
      <div class="control-panel__header">
        <span class="control-panel__title">Sélectionnez les imports à lancer</span>
        <span class="control-panel__order">Ordre d'exécution : Éléments → Tickets → Coûts → Images</span>
      </div>

      <div class="control-panel__checkboxes">
        <label class="checkbox-item" :class="{ 'checkbox-item--active': includeElements }">
          <input type="checkbox" v-model="includeElements" :disabled="importRunning" />
          <span class="checkbox-item__step">1</span>
          <span class="checkbox-item__label">Éléments (matériels)</span>
        </label>

        <div class="checkbox-arrow" aria-hidden="true">→</div>

        <label class="checkbox-item" :class="{ 'checkbox-item--active': includeTickets }">
          <input type="checkbox" v-model="includeTickets" :disabled="importRunning" />
          <span class="checkbox-item__step">2</span>
          <span class="checkbox-item__label">Tickets</span>
        </label>

        <div class="checkbox-arrow" aria-hidden="true">→</div>

        <label class="checkbox-item" :class="{ 'checkbox-item--active': includeCosts }">
          <input type="checkbox" v-model="includeCosts" :disabled="importRunning" />
          <span class="checkbox-item__step">3</span>
          <span class="checkbox-item__label">Coûts de tickets</span>
        </label>

        <div class="checkbox-arrow" aria-hidden="true">→</div>

        <label class="checkbox-item" :class="{ 'checkbox-item--active': includeImages }">
          <input type="checkbox" v-model="includeImages" :disabled="importRunning" />
          <span class="checkbox-item__step">4</span>
          <span class="checkbox-item__label">Images (ZIP)</span>
        </label>
      </div>

      <button
        class="btn-launch"
        @click="lancerImports"
        :disabled="importRunning || (!includeElements && !includeTickets && !includeCosts && !includeImages)"
      >
        <span v-if="importRunning" class="btn-launch__loading">
          <span class="spinner"></span>Import en cours…
        </span>
        <span v-else>▶ Lancer les imports sélectionnés</span>
      </button>
    </div>

    <!-- Composants enfants (upload + aperçu, sans bouton propre) -->
    <div class="imports-grid">
      <div class="import-card" :class="{ 'import-card--inactive': !includeElements }">
        <ImportElements
          v-model:runSignal="runElements"
          @done="onElementsDone"
        />
      </div>

      <div class="import-card" :class="{ 'import-card--inactive': !includeTickets }">
        <ImportTickets
          v-model:runSignal="runTickets"
          @done="onTicketsDone"
        />
      </div>

      <div class="import-card" :class="{ 'import-card--inactive': !includeCosts }">
        <ImportCosts
          v-model:runSignal="runCosts"
          @done="onCostsDone"
        />
      </div>

      <div class="import-card" :class="{ 'import-card--inactive': !includeImages }">
        <ImportImage
          v-model:runSignal="runImages"
          @done="onImagesDone"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.import-page {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}

.import-page h1 {
  font-size: 1.6rem;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 0.3rem;
}

.import-subtitle {
  color: #64748b;
  font-size: 0.95rem;
  margin-bottom: 1.5rem;
}

/* ── Panneau de contrôle ── */
.control-panel {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.control-panel__header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
}

.control-panel__title {
  font-size: 1rem;
  font-weight: 600;
  color: #1e293b;
}

.control-panel__order {
  font-size: 0.8rem;
  color: #94a3b8;
}

.control-panel__checkboxes {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
}

.checkbox-arrow {
  color: #cbd5e1;
  font-size: 1.1rem;
  font-weight: 300;
  user-select: none;
}

.checkbox-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.9rem;
  border: 1.5px solid #e5e7eb;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.18s ease;
  background: #f8fafc;
  user-select: none;
}

.checkbox-item input[type="checkbox"] {
  width: 15px;
  height: 15px;
  cursor: pointer;
  accent-color: #6366f1;
}

.checkbox-item--active {
  border-color: #a5b4fc;
  background: #eef2ff;
}

.checkbox-item__step {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #e5e7eb;
  font-size: 0.7rem;
  font-weight: 700;
  color: #6b7280;
  flex-shrink: 0;
}

.checkbox-item--active .checkbox-item__step {
  background: #6366f1;
  color: #fff;
}

.checkbox-item__label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
  white-space: nowrap;
}

/* ── Bouton principal ── */
.btn-launch {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem 2rem;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: white;
  border: none;
  border-radius: 10px;
  font-weight: 600;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.2s ease;
  min-width: 240px;
}

.btn-launch:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(99, 102, 241, 0.4);
}

.btn-launch:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.btn-launch__loading {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  display: inline-block;
  flex-shrink: 0;
}

@keyframes spin { to { transform: rotate(360deg); } }

/* ── Grille des composants ── */
.imports-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(520px, 1fr));
  gap: 1.25rem;
}

.import-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  overflow: hidden;
  transition: opacity 0.2s ease, border-color 0.2s ease;
}

.import-card--inactive {
  opacity: 0.45;
  border-color: #f1f5f9;
  pointer-events: none;
}
</style>