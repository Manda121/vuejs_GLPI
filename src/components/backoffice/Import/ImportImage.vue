<template>
  <div class="zip-importer">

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
      />

      <template v-if="!zipFile">
        <div class="drop-zone__icon">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="8" width="28" height="36" rx="3" fill="#e8f0fe" stroke="#4f7df3" stroke-width="2"/>
            <rect x="16" y="8" width="16" height="36" rx="2" fill="#c8d9fc" stroke="#4f7df3" stroke-width="1.5" stroke-dasharray="3 2"/>
            <path d="M20 22v8M20 22l-3 3M20 22l3 3" stroke="#4f7df3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <rect x="28" y="28" width="16" height="12" rx="2" fill="#4f7df3"/>
            <path d="M33 34h6M33 37h4" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
        </div>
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
          <button class="drop-zone__clear" @click.stop="clearFile" title="Retirer">✕</button>
        </div>
      </template>
    </div>

    <!-- Bouton lancer -->
    <button
      class="btn-import"
      :disabled="!zipFile || isProcessing"
      @click="startImport"
    >
      <span v-if="!isProcessing">▶ Lancer l'import</span>
      <span v-else class="btn-import__loading">
        <span class="spinner"></span> Import en cours…
      </span>
    </button>

    <!-- Progression -->
    <div v-if="results.length > 0 || isProcessing" class="progress-section">
      <div class="progress-bar-wrap">
        <div class="progress-bar" :style="{ width: progressPercent + '%' }"></div>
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
      <button class="btn-reset" @click="reset">Nouvel import</button>
    </div>

  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import JSZip from 'jszip';
import { Global } from '@/models/Assets/Global';
import Document from '@/models/Management/Document';

// ── Refs ──────────────────────────────────────────────────────────────
const fileInput    = ref(null);
const zipFile      = ref(null);
const isDragging   = ref(false);
const isProcessing = ref(false);
const importDone   = ref(false);
const results      = ref([]);
const totalCount   = ref(0);
const doneCount    = ref(0);

// ── Computed ──────────────────────────────────────────────────────────
const progressPercent = computed(() =>
  totalCount.value === 0 ? 0 : Math.round((doneCount.value / totalCount.value) * 100)
);
const successCount = computed(() => results.value.filter(r => r.status === 'success').length);
const skippedCount = computed(() => results.value.filter(r => r.status === 'skipped').length);
const failCount    = computed(() => results.value.filter(r => r.status === 'error').length);

// ── Fichier ───────────────────────────────────────────────────────────
function onDrop(e) {
  isDragging.value = false;
  const file = e.dataTransfer.files[0];
  if (file?.name.endsWith('.zip')) zipFile.value = file;
}

function onFileSelected(e) {
  const file = e.target.files[0];
  if (file) zipFile.value = file;
}

function clearFile() {
  zipFile.value = null;
  if (fileInput.value) fileInput.value.value = '';
  reset();
}

function formatSize(bytes) {
  if (bytes < 1024)        return bytes + ' o';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' Ko';
  return (bytes / (1024 * 1024)).toFixed(2) + ' Mo';
}

// ── Reset ─────────────────────────────────────────────────────────────
function reset() {
  results.value      = [];
  totalCount.value   = 0;
  doneCount.value    = 0;
  importDone.value   = false;
  isProcessing.value = false;
}

// ── Import principal ──────────────────────────────────────────────────
async function startImport() {
  if (!zipFile.value || isProcessing.value) return;

  reset();
  isProcessing.value = true;

  try {
    // 1. Lire le ZIP
    const zip = await JSZip.loadAsync(zipFile.value);

    // 2. Collecter les entrées image supportées (hors dossiers)
    const imageEntries = [];
    zip.forEach((relativePath, zipEntry) => {
      if (!zipEntry.dir && Document.isSupportedImage(relativePath)) {
        imageEntries.push({ relativePath, zipEntry });
      }
    });

    if (imageEntries.length === 0) {
      results.value.push({ filename: '—', status: 'skipped', message: 'Aucune image supportée trouvée dans le ZIP.' });
      importDone.value = true;
      return;
    }

    totalCount.value = imageEntries.length;

    // 3. Charger tous les éléments Global une seule fois
    const allElements = await Global.getAll(false);

    // 4. Traiter chaque image séquentiellement
    for (const { relativePath, zipEntry } of imageEntries) {
      const originalFilename = relativePath.split('/').pop();
      const elementName      = originalFilename.replace(/\.[^.]+$/, '');

      // Chercher l'élément correspondant (insensible à la casse)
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
        // Extraire via arraybuffer (jamais 'blob') pour garantir l'intégrité binaire.
        // JSZip.async('blob') peut corrompre les bytes > 0x7F (ex: signature PNG 0x89…).
        const arrayBuffer = await zipEntry.async('arraybuffer');

        // buildFileFromBuffer détecte le vrai format via magic bytes et corrige
        // l'extension si nécessaire — GLPI valide la cohérence extension/contenu binaire.
        const file = await Document.buildFileFromBuffer(arrayBuffer, originalFilename);

        // Un seul appel API : GLPI crée Document + Document_Item ensemble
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
    isProcessing.value = false;
    importDone.value   = true;
  }
}
</script>

<style scoped>
.zip-importer {
  font-family: 'Segoe UI', system-ui, sans-serif;
  max-width: 640px;
  margin: 0 auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* ── Drop zone ── */
.drop-zone {
  border: 2px dashed #c5d3f0;
  border-radius: 12px;
  background: #f8faff;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
  gap: 8px;
  min-height: 160px;
  position: relative;
}
.drop-zone--active {
  border-color: #4f7df3;
  background: #eef3ff;
}
.drop-zone--has-file {
  border-style: solid;
  border-color: #4f7df3;
  background: #f0f4ff;
  cursor: default;
  min-height: unset;
  padding: 20px 24px;
}
.drop-zone__input { display: none; }
.drop-zone__icon svg { width: 64px; height: 64px; }
.drop-zone__label { margin: 0; font-size: 15px; color: #444; }
.drop-zone__sub   { margin: 0; font-size: 13px; color: #888; }
.drop-zone__link  { color: #4f7df3; text-decoration: underline; cursor: pointer; }

.drop-zone__file-info {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
}
.drop-zone__file-icon { font-size: 28px; }
.drop-zone__filename {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #1a2744;
  word-break: break-all;
}
.drop-zone__filesize { margin: 0; font-size: 12px; color: #888; }
.drop-zone__clear {
  margin-left: auto;
  background: none;
  border: 1px solid #ccc;
  border-radius: 50%;
  width: 28px;
  height: 28px;
  cursor: pointer;
  font-size: 13px;
  color: #666;
  flex-shrink: 0;
  transition: background 0.15s;
}
.drop-zone__clear:hover { background: #ffeaea; border-color: #e55; color: #e55; }

/* ── Bouton import ── */
.btn-import {
  background: #4f7df3;
  color: #fff;
  border: none;
  border-radius: 10px;
  padding: 13px 28px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s, transform 0.1s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.btn-import:hover:not(:disabled) { background: #3a65d9; transform: translateY(-1px); }
.btn-import:disabled { background: #b0c0e8; cursor: not-allowed; }
.btn-import__loading { display: flex; align-items: center; gap: 10px; }

.spinner {
  width: 16px; height: 16px;
  border: 2px solid rgba(255,255,255,0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  display: inline-block;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* ── Progression ── */
.progress-section { display: flex; flex-direction: column; gap: 10px; }
.progress-bar-wrap {
  height: 6px;
  background: #e8edf8;
  border-radius: 99px;
  overflow: hidden;
}
.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #4f7df3, #7ba4f8);
  border-radius: 99px;
  transition: width 0.3s ease;
}
.progress-text { margin: 0; font-size: 13px; color: #666; }

/* ── Résultats ── */
.results-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 320px;
  overflow-y: auto;
  padding-right: 4px;
}
.result-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
}
.result-item--success { background: #f0faf3; }
.result-item--skipped { background: #fffbec; }
.result-item--error   { background: #fff1f1; }
.result-item__icon { font-size: 15px; flex-shrink: 0; margin-top: 1px; }
.result-item--success .result-item__icon { color: #2e9e5b; }
.result-item--skipped .result-item__icon { color: #c08a00; }
.result-item--error   .result-item__icon { color: #d93b3b; }
.result-item__name { font-weight: 600; color: #1a2744; min-width: 160px; word-break: break-all; }
.result-item__msg  { color: #555; }

/* ── Résumé ── */
.summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  background: #f4f7ff;
  border-radius: 10px;
  font-size: 14px;
}
.summary__ok   { color: #2e9e5b; }
.summary__skip { color: #c08a00; }
.summary__fail { color: #d93b3b; }
.btn-reset {
  background: none;
  border: 1px solid #c5d3f0;
  border-radius: 8px;
  padding: 7px 16px;
  font-size: 13px;
  color: #4f7df3;
  cursor: pointer;
  transition: background 0.15s;
}
.btn-reset:hover { background: #eef3ff; }
</style>