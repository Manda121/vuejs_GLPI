<template>
  <div class="costs-section">
    <h3>Coûts associés</h3>

    <div v-if="loading" class="small-loading">Chargement des coûts...</div>
    <div v-else-if="costs.length === 0" class="no-data-msg">Aucun coût enregistré pour ce ticket.</div>
    
    <div v-else v-for="cost in costs" :key="cost.id" class="cost-card">
      <div class="cost-header">
        <strong>{{ cost.name || 'Coût' }}</strong> 
        <span v-if="cost.comment" class="cost-comment">- {{ cost.comment }}</span>
      </div>
      <div class="cost-grid">
        <div class="cost-item">
          <span class="label">Coût Horaire:</span>
          <span class="value">{{ cost.cost_time }} €</span>
        </div>
        <div class="cost-item">
          <span class="label">Coût Fixe:</span>
          <span class="value">{{ cost.cost_fixed }} €</span>
        </div>
        <div class="cost-item">
          <span class="label">Coût Matériel:</span>
          <span class="value">{{ cost.cost_material }} €</span>
        </div>
        <div class="cost-item total">
          <span class="label">Total:</span>
          <span class="value">{{ parseFloat(cost.cost_time) + parseFloat(cost.cost_fixed) + parseFloat(cost.cost_material) }} €</span>
        </div>
      </div>
      <div class="cost-dates" v-if="cost.date_begin">
        <small>Période: {{ formatDate(cost.date_begin) }} au {{ formatDate(cost.date_end) }}</small>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import Cost from '@/models/Assistances/Cost.js'; // Ajustez le chemin

const props = defineProps({
  id_ticket: {
    type: [Number, String],
    required: true
  }
});

const costs = ref([]);
const loading = ref(true);

const loadCosts = async () => {
  if (!props.id_ticket) return;
  try {
    loading.value = true;
    costs.value = await Cost.getByTicketId(props.id_ticket);
  } catch (err) {
    console.error("Erreur lors de la récupération des coûts:", err);
  } finally {
    loading.value = false;
    // console.log("Coûts chargés pour le ticket", props.id_ticket, ":", costs.value);
  }
};

const formatDate = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('fr-FR');
};

onMounted(loadCosts);
watch(() => props.id_ticket, loadCosts);
</script>

<style scoped>
.costs-section { margin-top: 20px; }
.small-loading { font-style: italic; color: #666; }
.no-data-msg { color: #888; font-size: 0.9em; }
.cost-card {
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 12px;
  background-color: #fafafa;
  margin-bottom: 10px;
}
.cost-grid {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
  background: #fff;
  padding: 8px;
  border-radius: 4px;
  border: 1px dashed #ccc;
}
.cost-item { display: flex; flex-direction: column; }
.cost-item .label { font-size: 0.8rem; color: #666; }
.cost-item .value { font-weight: bold; color: #333; }
.cost-item.total .value { color: #d9534f; }
.cost-dates { margin-top: 8px; color: #888; text-align: right; }
</style>