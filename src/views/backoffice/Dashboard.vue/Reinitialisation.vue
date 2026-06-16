<script setup>
import { ref, computed } from 'vue';
import ElementReset from '@/components/backoffice/Element/ElementReset.vue';
import TicketReset from '@/components/backoffice/Ticket/TicketReset.vue';
import TicketProblemReset from '@/components/backoffice/Ticket/TicketProblemReset.vue';
import TicketCostReset from '@/components/backoffice/Ticket/TicketCostReset.vue';
import ModelReset from '@/components/backoffice/Dropdowns/ModelReset.vue';
import ManufacturerReset from '@/components/backoffice/Dropdowns/ManufacturerReset.vue';
import DocumentReset from '@/components/backoffice/Document/DocumentReset.vue';
import { CostSqlite } from '@/models/Sqlite/CostSqlite';
import { ReouvertureSqlite } from '@/models/Sqlite/ReouvertureSqlite';

import { MvtSqlite } from '@/models/Sqlite/MvtSqlite';

const modules = [
  { key: 'element', label: 'Actifs', component: ElementReset },
  { key: 'ticket', label: 'Tickets', component: TicketReset },
  { key: 'problem', label: 'Problèmes', component: TicketProblemReset },
  { key: 'cost', label: 'Coûts', component: TicketCostReset },
  { key: 'models', label: 'Modèles', component: ModelReset },
  { key: 'manufacturer', label: 'Fabricants', component: ManufacturerReset },
  { key: 'document', label: 'Documents', component: DocumentReset }
];

const selectedModules = ref([]);
const trigger = ref(0);
const hasSelection = computed(() => selectedModules.value.length > 0);
const launchReset = async () => {
  await CostSqlite.purge();
  await ReouvertureSqlite.purge();

  await MvtSqlite.purge();
  if (!hasSelection.value) return;
  trigger.value += 1;
};
</script>

<template>
  <div class="reinitialisation-page">
    <div class="page-header">
      <h1>Réinitialisation</h1>
      <p class="page-description">
        Sélectionnez les modules à réinitialiser puis lancez l'opération. Les actions sont exécutées en une seule passe, sans confirmation ni alertes.
      </p>
    </div>

    <section class="selector-panel">
      <div class="section-title">Modules disponibles</div>
      <div class="module-options">
        <label v-for="module in modules" :key="module.key" class="module-checkbox">
          <input type="checkbox" :value="module.key" v-model="selectedModules" />
          <span>{{ module.label }}</span>
        </label>
      </div>
      <button class="reset-action-button" :disabled="!hasSelection" @click="launchReset">
        Réinitialiser les modules sélectionnés
      </button>
    </section>

    <section class="modules-grid">
      <component
        v-for="module in modules"
        :key="module.key"
        :is="module.component"
        :autoexecute="selectedModules.includes(module.key)"
        :trigger="trigger"
        class="module-card"
      />
    </section>
  </div>
</template>

<style>
.reinitialisation-page {
  max-width: 1160px;
  margin: 0 auto;
  padding: 18px;
  color: #222;
}
.page-header {
  margin-bottom: 18px;
}
.page-header h1 {
  margin: 0 0 8px;
  font-size: 1.9rem;
}
.page-description {
  margin: 0;
  color: #4b5563;
  line-height: 1.5;
  max-width: 760px;
}
.selector-panel {
  border: 1px solid #d1d5db;
  background: #f8fafc;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 18px;
}
.section-title {
  font-weight: 600;
  margin-bottom: 12px;
}
.module-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}
.module-checkbox {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  background: #fff;
  color: #1f2937;
}
.module-checkbox input {
  accent-color: #4b5563;
}
.reset-action-button {
  display: inline-flex;
  width: 100%;
  padding: 12px 16px;
  border: none;
  border-radius: 10px;
  background: #374151;
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}
.reset-action-button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.modules-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
}
.module-card {
  padding: 0;
}
</style>