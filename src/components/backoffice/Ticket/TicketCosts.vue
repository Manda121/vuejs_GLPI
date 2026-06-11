<template>
  <div class="costs-section">
    <h3>Coûts associés</h3>

    <div v-if="loading" class="small-loading">Chargement des coûts...</div>
    <div v-else-if="costs.length === 0" class="no-data-msg">Aucun coût enregistré pour ce ticket.</div>
    
    <div v-else v-for="cost in costs" :key="cost.id" class="cost-card">
      <div class="cost-header">
        <strong>{{ cost.name || 'Coût' }}</strong> 
        <span v-if="cost.comment" class="cost-comment"> - {{ cost.comment }}</span>
      </div>
      
      <div class="cost-grid">
        <div class="cost-item">
          <span class="label">Durée:</span>
          <span class="value">{{ formatDuration(cost.duration) }}</span>
        </div>
        <div class="cost-item">
          <span class="label">Coût Horaire:</span>
          <span class="value">{{ formatPrice(cost.cost_time) }}</span>
        </div>
        <div class="cost-item">
          <span class="label">Coût Fixe:</span>
          <span class="value">{{ formatPrice(cost.cost_fixed) }}</span>
        </div>
        <div class="cost-item">
          <span class="label">Coût Matériel:</span>
          <span class="value">{{ formatPrice(cost.cost_material) }}</span>
        </div>
        <div class="cost-item total">
          <span class="label">Total:</span>
          <span class="value">{{ formatPrice(cost.totalcost || calculateTotal(cost)) }}</span>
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
import Cost from '@/models/Assistances/Cost.js';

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
  }
};

// Formate les prix pour éviter les crashs si la valeur est absente ou une String brute de GLPI
const formatPrice = (value) => {
  const price = parseFloat(value) || 0;
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(price);
};

// Convertit les secondes de GLPI en chaînes lisibles (ex: 1h 30m ou 45m)
const formatDuration = (seconds) => {
  const sec = parseInt(seconds) || 0;
  if (sec === 0) return '0 min';
  
  const hours = Math.floor(sec / 3600);
  const minutes = Math.round((sec % 3600) / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes > 0 ? minutes + 'm' : ''}`;
  }
  return `${minutes} min`;
};

// Formule de secours si GLPI ne fournit pas la propriété d'agrégation nativement
const calculateTotal = (cost) => {
  const hourly = parseFloat(cost.cost_time) || 0;
  const durationInHours = (parseInt(cost.duration) || 0) / 3600; // Conversion indispensable des secondes en heures
  const fixed = parseFloat(cost.cost_fixed) || 0;
  const material = parseFloat(cost.cost_material) || 0;
  
  return (hourly * durationInHours) + fixed + material;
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
.cost-header { font-size: 0.95rem; color: #1e293b; }
.cost-comment { font-style: italic; color: #6b7280; font-size: 0.85rem; }
.cost-grid {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-top: 10px;
  background: #fff;
  padding: 10px;
  border-radius: 6px;
  border: 1px dashed #cbd5e1;
  flex-wrap: wrap; /* Évite les débordements sur petit écran */
}
.cost-item { display: flex; flex-direction: column; min-width: 80px; }
.cost-item .label { font-size: 0.75rem; color: #64748b; margin-bottom: 2px; }
.cost-item .value { font-weight: 600; color: #334155; font-size: 0.88rem; }
.cost-item.total .value { color: #ef4444; font-weight: 700; }
.cost-dates { margin-top: 8px; color: #94a3b8; text-align: right; }
</style>