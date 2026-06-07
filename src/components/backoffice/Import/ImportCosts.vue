<script setup>
import { ref } from 'vue';
import Cost from '@/models/Assistances/Cost';
import Ticket from '@/models/Assistances/Ticket';

const csvRows = ref([]);
const headers = ref([]);
const importing = ref(false);
const progress = ref(0);
const results = ref({ created: 0, skipped: 0, errors: [] });
const importDone = ref(false);

/**
 * Parse un CSV avec gestion des champs contenant des virgules entre guillemets
 */
function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Convertit un nombre au format français ("8,7") en float (8.7)
 */
function parseDecimal(value) {
  if (!value && value !== 0) return 0;
  return parseFloat(String(value).replace(',', '.')) || 0;
}

function onFileChange(event) {
  const file = event.target.files[0];
  if (!file) return;

  importDone.value = false;
  results.value = { created: 0, skipped: 0, errors: [] };

  const reader = new FileReader();
  reader.onload = (e) => {
    const text = e.target.result;
    const lines = text.split(/\r?\n/).filter(line => line.trim());
    if (lines.length === 0) return;

    headers.value = parseCsvLine(lines[0]);
    csvRows.value = [];

    for (let i = 1; i < lines.length; i++) {
      const values = parseCsvLine(lines[i]);
      const row = {};
      headers.value.forEach((h, idx) => {
        row[h] = values[idx] || '';
      });
      csvRows.value.push(row);
    }
  };
  reader.readAsText(file, 'UTF-8');
}

async function startImport() {
  if (csvRows.value.length === 0) return;

  importing.value = true;
  importDone.value = false;
  progress.value = 0;
  results.value = { created: 0, skipped: 0, errors: [] };

  // Pré-charger les tickets existants pour résoudre les Num_Ticket
  let allTickets = [];
  try {
    allTickets = await Ticket.getAll(false);
  } catch (err) {
    console.error("Impossible de charger les tickets existants :", err);
  }

  // Pré-charger les coûts existants pour vérifier les doublons
  let existingCosts = [];
  try {
    existingCosts = await Cost.getAll();
  } catch (err) {
    console.error("Impossible de charger les coûts existants :", err);
  }

  for (let i = 0; i < csvRows.value.length; i++) {
    const row = csvRows.value[i];
    try {
      const ticketNum = parseInt(row.Num_Ticket);
      const duration = parseInt(row.Duration_second) || 0;
      const timeCost = parseDecimal(row.Time_Cost);
      const fixedCost = parseDecimal(row.Fixed_Cost);

      // Trouver le ticket correspondant par son numéro (id)
      const ticket = allTickets.find(t => t.id === ticketNum);
      if (!ticket) {
        results.value.errors.push(`Ligne ${i + 1} : Ticket #${ticketNum} non trouvé`);
        progress.value = Math.round(((i + 1) / csvRows.value.length) * 100);
        continue;
      }

      // Vérification des doublons : même ticket, même durée, même coût fixe, même coût temps
      const isDuplicate = existingCosts.some(c =>
        c.tickets_id === ticketNum &&
        c.actiontime === duration &&
        c.cost_time === timeCost &&
        c.cost_fixed === fixedCost
      );

      if (isDuplicate) {
        results.value.skipped++;
      } else {
        await Cost.create({
          tickets_id: ticketNum,
          actiontime: duration,
          cost_time: timeCost,
          cost_fixed: fixedCost,
          name: `Coût import - Ticket #${ticketNum}`
        });
        results.value.created++;
      }
    } catch (error) {
      results.value.errors.push(`Ligne ${i + 1} : ${error.message || error}`);
    }
    progress.value = Math.round(((i + 1) / csvRows.value.length) * 100);
  }

  importing.value = false;
  importDone.value = true;
}
</script>

<template>
  <div class="import-section">
    <h3>Import des Coûts de Tickets</h3>
    <p class="import-desc">
      Format attendu : <code>Num_Ticket, Duration_second, Time_Cost, Fixed_Cost</code>
    </p>

    <div class="file-upload">
      <label class="file-label">
        <input type="file" accept=".csv" @change="onFileChange" />
        <span class="file-btn">📂 Choisir un fichier CSV</span>
      </label>
    </div>

    <!-- Aperçu -->
    <div v-if="csvRows.length > 0" class="preview-section">
      <h4>Aperçu ({{ csvRows.length }} lignes)</h4>
      <div class="table-wrapper">
        <table class="preview-table">
          <thead>
            <tr>
              <th v-for="h in headers" :key="h">{{ h }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, idx) in csvRows" :key="idx">
              <td v-for="h in headers" :key="h">{{ row[h] }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <button class="btn-import" @click="startImport" :disabled="importing">
        {{ importing ? 'Import en cours...' : '🚀 Lancer l\'import' }}
      </button>
    </div>

    <!-- Barre de progression -->
    <div v-if="importing || importDone" class="progress-section">
      <div class="progress-bar-track">
        <div class="progress-bar-fill" :style="{ width: progress + '%' }">{{ progress }}%</div>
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

.import-desc {
  color: #6b7280;
  font-size: 0.9rem;
  margin-bottom: 1rem;
}

.import-desc code {
  background: #f3f4f6;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.85rem;
}

.file-upload {
  margin-bottom: 1.5rem;
}

.file-label input[type="file"] {
  display: none;
}

.file-btn {
  display: inline-block;
  padding: 0.6rem 1.2rem;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: white;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.2s ease;
}

.file-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.4);
}

.preview-section {
  margin-top: 1rem;
}

.preview-section h4 {
  margin-bottom: 0.75rem;
  color: #374151;
}

.table-wrapper {
  overflow-x: auto;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
  margin-bottom: 1rem;
}

.preview-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}

.preview-table th {
  background: #f8fafc;
  padding: 0.6rem 0.8rem;
  text-align: left;
  font-weight: 600;
  color: #374151;
  border-bottom: 2px solid #e5e7eb;
  white-space: nowrap;
}

.preview-table td {
  padding: 0.5rem 0.8rem;
  border-bottom: 1px solid #f3f4f6;
  color: #4b5563;
}

.preview-table tr:hover td {
  background: #f9fafb;
}

.btn-import {
  padding: 0.7rem 1.5rem;
  background: linear-gradient(135deg, #10b981, #059669);
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-import:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
}

.btn-import:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.progress-section {
  margin-top: 1.5rem;
}

.progress-bar-track {
  width: 100%;
  height: 28px;
  background: #e5e7eb;
  border-radius: 14px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #6366f1, #8b5cf6);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 600;
  font-size: 0.8rem;
  transition: width 0.3s ease;
  min-width: 40px;
}

.results-section {
  margin-top: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.result-item {
  padding: 0.6rem 1rem;
  border-radius: 8px;
  font-weight: 500;
}

.result-success {
  background: #ecfdf5;
  color: #065f46;
}

.result-skip {
  background: #fffbeb;
  color: #92400e;
}

.result-error {
  background: #fef2f2;
  color: #991b1b;
}

.result-error ul {
  margin-top: 0.5rem;
  padding-left: 1.5rem;
  font-weight: 400;
  font-size: 0.85rem;
}
</style>
