<script setup>
import { ref, computed, watch } from 'vue';
import JSZip from 'jszip';
import { Global } from '@/models/Assets/Global';
import Document from '@/models/Management/Document';

const runSignal = defineModel('runSignal');
const emit = defineEmits(['done']);
const isRunning = ref(false);

const fileInput  = ref(null);
const zipFile    = ref(null);
const isDragging = ref(false);
const importDone = ref(false);
const results    = ref([]);
const totalCount = ref(0);
const doneCount  = ref(0);

const progressPercent = computed(() =>
  totalCount.value === 0 ? 0 : Math.round((doneCount.value / totalCount.value) * 100)
);
const successCount = computed(() => results.value.filter(r => r.status === 'success').length);
const skippedCount = computed(() => results.value.filter(r => r.status === 'skipped').length);
const failCount    = computed(() => results.value.filter(r => r.status === 'error').length);

function onDrop(e) {
  isDragging.value = false;
  const file = e.dataTransfer.files[0];
  if (file?.name.endsWith('.zip')) { zipFile.value = file; clearResults(); }
}

function onFileSelected(e) {
  const file = e.target.files[0];
  if (file) { zipFile.value = file; clearResults(); }
}

function clearFile() {
  zipFile.value = null;
  if (fileInput.value) fileInput.value.value = '';
  clearResults();
}

function clearResults() {
  results.value    = [];
  totalCount.value = 0;
  doneCount.value  = 0;
  importDone.value = false;
}

function formatSize(bytes) {
  if (bytes < 1024)        return bytes + ' o';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' Ko';
  return (bytes / (1024 * 1024)).toFixed(2) + ' Mo';
}

async function runImport() {
  if (!zipFile.value) {
    emit('done');
    return;
  }

  clearResults();

  try {
    const zip = await JSZip.loadAsync(zipFile.value);

    const imageEntries = [];
    zip.forEach((relativePath, zipEntry) => {
      if (!zipEntry.dir && Document.isSupportedImage(relativePath)) {
        imageEntries.push({ relativePath, zipEntry });
      }
    });

    if (imageEntries.length === 0) {
      results.value.push({ filename: '—', status: 'skipped', message: 'Aucune image supportée trouvée dans le ZIP.' });
      importDone.value = true;
      emit('done');
      return;
    }

    totalCount.value = imageEntries.length;

    const allElements = await Global.getAll(false);

    for (const { relativePath, zipEntry } of imageEntries) {
      const originalFilename = relativePath.split('/').pop();
      const elementName      = originalFilename.replace(/\.[^.]+$/, '');

      const normalizedSearch = elementName.trim().toLowerCase();
      const element = allElements.find(
        el => el.name && el.name.trim().toLowerCase() === normalizedSearch
      );

      if (!element) {
        results.value.push({
          filename: originalFilename,
          status:   'skipped',
          message:  `Aucun élément nommé "${elementName}" trouvé dans GLPI.`,
        });
        doneCount.value++;
        continue;
      }

      try {
        // arraybuffer garantit l'intégrité binaire (async('blob') peut corrompre PNG/GIF)
        const arrayBuffer = await zipEntry.async('arraybuffer');

        // buildFileFromBuffer détecte le vrai format via magic bytes et corrige
        // l'extension si nécessaire — GLPI valide la cohérence extension/contenu
        const file = await Document.buildFileFromBuffer(arrayBuffer, originalFilename);

        await Document.importFromElement(element, file);

        results.value.push({
          filename: file.name,
          status:   'success',
          message:  `Associé à "${element.name}" (${element._itemtype} #${element.id})`,
        });
      } catch (err) {
        console.error(`Erreur pour "${originalFilename}" :`, err);
        results.value.push({
          filename: originalFilename,
          status:   'error',
          message:  err?.response?.data?.message || err.message || 'Erreur inconnue',
        });
      }

      doneCount.value++;
    }
  } catch (err) {
    console.error('Erreur critique lors de la lecture du ZIP :', err);
    results.value.push({
      filename: zipFile.value.name,
      status:   'error',
      message:  'Impossible de lire le fichier ZIP : ' + err.message,
    });
  } finally {
    importDone.value = true;
    emit('done');
  }
}

// Déclenché par le bouton global du parent (ImportData.vue)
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
      <span class="step-badge">4</span>
      <div>
        <h3>Images (ZIP)</h3>
        <p class="import-desc">
          Fichier ZIP contenant des images nommées selon les éléments GLPI
        </p>
      </div>
    </div>

    <!-- Zone de drop -->
    <div
      class="drop-zone"
      :class="{
        'drop-zone--active':   isDragging,
        'drop-zone--has-file': zipFile,
      }"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="onDrop"
      @click="!zipFile && fileInput.click()"
    >
      <input
        ref="fileInput"
        type="file"
        accept=".zip"
        class="drop-zone__input"
        @change="onFileSelected"
        :disabled="isRunning"
      />

      <template v-if="!zipFile">
        <div class="drop-zone__icon">🗜️</div>
        <p class="drop-zone__label">Déposer un fichier <strong>.zip</strong> ici</p>
        <p class="drop-zone__sub">ou <span class="drop-zone__link">parcourir</span></p>
      </template>

      <template v-else>
        <div class="drop-zone__file-info">
          <span class="drop-zone__file-icon">🗜️</span>
          <div>
            <p class="drop-zone__filename">{{ zipFile.name }}</p>
            <p class="drop-zone__filesize">{{ formatSize(zipFile.size) }}</p>
          </div>
          <button class="drop-zone__clear" @click.stop="clearFile" title="Retirer" :disabled="isRunning">✕</button>
        </div>
      </template>
    </div>

    <!-- Barre de progression (visible dès que l'import démarre ou est terminé) -->
    <div v-if="isRunning || importDone" class="progress-section">
      <div class="progress-bar-track">
        <div class="progress-bar-fill" :style="{ width: progressPercent + '%' }"></div>
      </div>
      <p class="progress-text">{{ doneCount }} / {{ totalCount }} images traitées</p>

      <div class="results-list">
        <div
          v-for="(r, i) in results"
          :key="i"
          class="result-item"
          :class="`result-item--${r.status}`"
        >
          <span class="result-item__icon">
            {{ r.status === 'success' ? '✔' : r.status === 'skipped' ? '⚠' : '✘' }}
          </span>
          <span class="result-item__name">{{ r.filename }}</span>
          <span class="result-item__msg">{{ r.message }}</span>
        </div>
      </div>
    </div>

    <!-- Résumé final -->
    <div v-if="importDone" class="summary">
      <p>
        <strong class="summary__ok">{{ successCount }} réussi(s)</strong>
        &nbsp;·&nbsp;
        <strong class="summary__skip">{{ skippedCount }} ignoré(s)</strong>
        &nbsp;·&nbsp;
        <strong class="summary__fail">{{ failCount }} échoué(s)</strong>
      </p>
    </div>
  </div>
</template>

<style scoped>
.import-section { padding: 1.5rem; }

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
  background: #10b981;
  color: #fff;
  font-size: 0.8rem;
  font-weight: 700;
  flex-shrink: 0;
  margin-top: 2px;
}

.import-section__header h3 { margin: 0 0 0.2rem; font-size: 1rem; font-weight: 600; color: #1e293b; }
.import-desc { color: #6b7280; font-size: 0.82rem; margin: 0; }

/* ── Drop zone ── */
.drop-zone {
  border: 2px dashed #c5d3f0;
  border-radius: 10px;
  background: #f8faff;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 28px 20px;
  gap: 6px;
  min-height: 120px;
  position: relative;
}
.drop-zone--active   { border-color: #6366f1; background: #eef3ff; }
.drop-zone--has-file { border-style: solid; border-color: #6366f1; background: #f0f4ff; cursor: default; min-height: unset; padding: 14px 20px; }
.drop-zone__input    { display: none; }
.drop-zone__icon     { font-size: 28px; }
.drop-zone__label    { margin: 0; font-size: 0.875rem; color: #444; }
.drop-zone__sub      { margin: 0; font-size: 0.8rem; color: #888; }
.drop-zone__link     { color: #6366f1; text-decoration: underline; cursor: pointer; }

.drop-zone__file-info {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}
.drop-zone__file-icon { font-size: 22px; }
.drop-zone__filename  { margin: 0; font-size: 0.875rem; font-weight: 600; color: #1a2744; word-break: break-all; }
.drop-zone__filesize  { margin: 0; font-size: 0.75rem; color: #888; }
.drop-zone__clear {
  margin-left: auto;
  background: none;
  border: 1px solid #ccc;
  border-radius: 50%;
  width: 26px;
  height: 26px;
  cursor: pointer;
  font-size: 12px;
  color: #666;
  flex-shrink: 0;
  transition: background 0.15s;
}
.drop-zone__clear:hover { background: #ffeaea; border-color: #e55; color: #e55; }

/* ── Progression ── */
.progress-section { margin-top: 1rem; display: flex; flex-direction: column; gap: 8px; }
.progress-bar-track { width: 100%; height: 5px; background: #e8edf8; border-radius: 99px; overflow: hidden; }
.progress-bar-fill  { height: 100%; background: linear-gradient(90deg, #6366f1, #10b981); border-radius: 99px; transition: width 0.3s ease; }
.progress-text      { margin: 0; font-size: 0.78rem; color: #6b7280; }

.results-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 240px;
  overflow-y: auto;
}

.result-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 0.8rem;
}
.result-item--success { background: #f0faf3; }
.result-item--skipped { background: #fffbec; }
.result-item--error   { background: #fff1f1; }

.result-item__icon    { flex-shrink: 0; margin-top: 1px; }
.result-item--success .result-item__icon { color: #2e9e5b; }
.result-item--skipped .result-item__icon { color: #c08a00; }
.result-item--error   .result-item__icon { color: #d93b3b; }
.result-item__name    { font-weight: 600; color: #1a2744; min-width: 120px; word-break: break-all; }
.result-item__msg     { color: #555; }

/* ── Résumé ── */
.summary {
  padding: 10px 14px;
  background: #f4f7ff;
  border-radius: 8px;
  font-size: 0.875rem;
}
.summary p { margin: 0; }
.summary__ok   { color: #2e9e5b; }
.summary__skip { color: #c08a00; }
.summary__fail { color: #d93b3b; }
</style>