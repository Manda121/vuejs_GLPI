<script setup>
import { ref, watch } from 'vue';
import { Global } from '@/models/Assets/Global';

const runSignal = defineModel('runSignal');
const emit = defineEmits(['done']);
const isRunning = ref(false);

const fileInput  = ref(null);
const csvRows    = ref([]);
const headers    = ref([]);
const progress   = ref(0);
const results    = ref({ created: 0, skipped: 0, errors: [] });
const importDone = ref(false);
const hasFile    = ref(false);

function onFileChange(event) {
  const file = event.target.files[0];
  if (!file) { hasFile.value = false; return; }

  importDone.value = false;
  hasFile.value = true;
  results.value = { created: 0, skipped: 0, errors: [] };

  const reader = new FileReader();
  reader.onload = (e) => {
    const text = e.target.result;
    const lines = text.split(/\r?\n/).filter(line => line.trim());
    if (lines.length === 0) return;

    headers.value = lines[0].split(',').map(h => h.trim());
    csvRows.value = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const row = {};
      headers.value.forEach((h, idx) => { row[h] = values[idx] || ''; });
      csvRows.value.push(row);
    }
  };
  reader.readAsText(file, 'UTF-8');
}

async function runImport() {
  if (csvRows.value.length === 0) {
    emit('done', false);
    return;
  }

  importDone.value = false;
  progress.value = 0;
  results.value = { created: 0, skipped: 0, errors: [] };
  let success = true;

  for (let i = 0; i < csvRows.value.length; i++) {
    const row = csvRows.value[i];
    try {
      const existing = await Global.findByName(row.Name);
      if (existing) {
        results.value.skipped++;
      } else {
        await Global.createFromCsv(row);
        results.value.created++;
      }
    } catch (error) {
      results.value.errors.push(`Ligne ${i + 1} (${row.Name}) : ${error.message || error}`);
      success = false;
    }
    progress.value = Math.round(((i + 1) / csvRows.value.length) * 100);
  }

  importDone.value = true;
  emit('done', success && results.value.errors.length === 0);
}

watch(runSignal, async (newValue, oldValue) => {
  if (newValue === oldValue || !newValue) return;
  if (isRunning.value) return;

  isRunning.value = true;
  try {
    await runImport();
  } finally {
    isRunning.value = false;
  }
});
</script>

<template>
  <div class="import-section">
    <div class="import-section__header">
      <span class="step-badge">1</span>
      <div>
        <h3>Éléments (matériels)</h3>
        <p class="import-desc">
          Format : <code>Name, Status, Location, Manufacturer, Item_Type, Model, Inventory_Number, User</code>
        </p>
      </div>
    </div>

    <div class="file-upload">
      <label class="file-label">
        <input
          type="file"
          accept=".csv"
          @change="onFileChange"
          ref="fileInput"
          :disabled="isRunning"
        />
        <span class="file-btn" :class="{ 'file-btn--chosen': hasFile }">
          {{ hasFile ? `✔ ${csvRows.length} ligne(s) chargée(s)` : '📂 Choisir un fichier CSV' }}
        </span>
      </label>
    </div>

    <!-- Aperçu -->
    <div v-if="csvRows.length > 0 && !isRunning && !importDone" class="preview-section">
      <p class="preview-count">Aperçu — {{ csvRows.length }} ligne(s)</p>
      <div class="table-wrapper">
        <table class="preview-table">
          <thead>
            <tr><th v-for="h in headers" :key="h">{{ h }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="(row, idx) in csvRows.slice(0, 5)" :key="idx">
              <td v-for="h in headers" :key="h">{{ row[h] }}</td>
            </tr>
            <tr v-if="csvRows.length > 5">
              <td :colspan="headers.length" class="preview-more">
                … et {{ csvRows.length - 5 }} autre(s) ligne(s)
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Barre de progression -->
    <div v-if="isRunning || importDone" class="progress-section">
      <div class="progress-bar-track">
        <div class="progress-bar-fill" :style="{ width: progress + '%' }">
          {{ progress }}%
        </div>
      </div>
    </div>

    <!-- Résultats -->
    <div v-if="importDone" class="results-section">
      <div class="result-item result-success">✅ Créés : {{ results.created }}</div>
      <div class="result-item result-skip">⏭️ Doublons ignorés : {{ results.skipped }}</div>
      <div v-if="results.errors.length > 0" class="result-item result-error">
        ❌ Erreurs ({{ results.errors.length }}) :
        <ul>
          <li v-for="(err, idx) in results.errors" :key="idx">{{ err }}</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.import-section {
  padding: 1.5rem;
}

.import-section__header {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.step-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #6366f1;
  color: #fff;
  font-size: 0.8rem;
  font-weight: 700;
  flex-shrink: 0;
  margin-top: 2px;
}

.import-section__header h3 {
  margin: 0 0 0.2rem;
  font-size: 1rem;
  font-weight: 600;
  color: #1e293b;
}

.import-desc {
  color: #6b7280;
  font-size: 0.82rem;
  margin: 0;
}

.import-desc code {
  background: #f3f4f6;
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 0.78rem;
}

/* ── Upload ── */
.file-upload { margin-bottom: 1rem; }

.file-label input[type="file"] { display: none; }

.file-btn {
  display: inline-block;
  padding: 0.55rem 1.1rem;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: white;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.875rem;
  transition: all 0.2s ease;
}

.file-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(99,102,241,0.35); }

.file-btn--chosen {
  background: linear-gradient(135deg, #10b981, #059669);
}

/* ── Aperçu ── */
.preview-count { font-size: 0.82rem; color: #6b7280; margin: 0 0 0.5rem; }

.table-wrapper {
  overflow-x: auto;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
  margin-bottom: 0.75rem;
}

.preview-table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }

.preview-table th {
  background: #f8fafc;
  padding: 0.5rem 0.7rem;
  text-align: left;
  font-weight: 600;
  color: #374151;
  border-bottom: 2px solid #e5e7eb;
  white-space: nowrap;
}

.preview-table td {
  padding: 0.45rem 0.7rem;
  border-bottom: 1px solid #f3f4f6;
  color: #4b5563;
}

.preview-table tr:hover td { background: #f9fafb; }

.preview-more {
  text-align: center;
  color: #9ca3af;
  font-style: italic;
  padding: 0.5rem;
}

/* ── Progression ── */
.progress-section { margin-top: 0.75rem; }

.progress-bar-track {
  width: 100%;
  height: 26px;
  background: #e5e7eb;
  border-radius: 13px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #6366f1, #8b5cf6);
  border-radius: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 600;
  font-size: 0.75rem;
  transition: width 0.3s ease;
  min-width: 36px;
}

/* ── Résultats ── */
.results-section { margin-top: 1rem; display: flex; flex-direction: column; gap: 0.4rem; }

.result-item {
  padding: 0.55rem 0.9rem;
  border-radius: 8px;
  font-weight: 500;
  font-size: 0.875rem;
}

.result-success { background: #ecfdf5; color: #065f46; }
.result-skip    { background: #fffbeb; color: #92400e; }
.result-error   { background: #fef2f2; color: #991b1b; }

.result-error ul {
  margin-top: 0.4rem;
  padding-left: 1.25rem;
  font-weight: 400;
  font-size: 0.8rem;
}
</style>