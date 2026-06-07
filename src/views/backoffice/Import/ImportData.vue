<script setup>
import { ref } from 'vue';
import ImportElements from '@/components/backoffice/Import/ImportElements.vue';
import ImportTickets from '@/components/backoffice/Import/ImportTickets.vue';
import ImportCosts from '@/components/backoffice/Import/ImportCosts.vue';

const activeTab = ref('elements');

const tabs = [
  { key: 'elements', label: '📦 Éléments', icon: '📦' },
  { key: 'tickets', label: '🎫 Tickets', icon: '🎫' },
  { key: 'costs', label: '💰 Coûts', icon: '💰' },
];
</script>

<template>
  <div class="import-page">
    <h1>Import de Données CSV</h1>
    <p class="import-subtitle">Importez vos données dans GLPI à partir de fichiers CSV</p>

    <!-- Onglets -->
    <div class="tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        :class="['tab-btn', { active: activeTab === tab.key }]"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- Contenu des onglets -->
    <div class="tab-content">
      <ImportElements />
      <ImportTickets />
      <ImportCosts />
    </div>
  </div>
</template>

<style scoped>
.import-page {
  padding: 2rem;
  max-width: 1100px;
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
  margin-bottom: 2rem;
}

.tabs {
  display: flex;
  gap: 0.5rem;
  border-bottom: 2px solid #e5e7eb;
  margin-bottom: 1.5rem;
}

.tab-btn {
  padding: 0.7rem 1.4rem;
  background: none;
  border: none;
  border-bottom: 3px solid transparent;
  font-size: 0.95rem;
  font-weight: 600;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s ease;
  border-radius: 6px 6px 0 0;
}

.tab-btn:hover {
  color: #4f46e5;
  background: #f5f3ff;
}

.tab-btn.active {
  color: #4f46e5;
  border-bottom-color: #6366f1;
  background: #f5f3ff;
}

.tab-content {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}
</style>
