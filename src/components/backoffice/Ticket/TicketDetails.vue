<template>
  <div class="ticket-card-container">
    <button @click="id_ticket = null" v-if="id_ticket">X</button>
    <div v-if="loading" class="main-loading">Chargement de la fiche ticket...</div>
    <div v-else-if="error" class="error-box">{{ error }}</div>
    
    <div v-else-if="ticket" class="ticket-details-sheet">
      <div class="ticket-main-header">
        <span class="ticket-id-tag">#{{ ticket.id }}</span>
        <h2>{{ ticket.name }}</h2>
      </div>

      <div class="metadata-grid">
        <div class="meta-cell">
          <strong>Statut:</strong> 
          <span :class="'status-badge status-' + ticket.status">
            {{ ticket.status_details?.name || 'Statut ' + ticket.status }}
          </span>
        </div>
        <div class="meta-cell">
          <strong>Priorité:</strong> <span>{{ ticket.priority }}</span>
        </div>
        <div class="meta-cell">
          <strong>Date de création:</strong> <span>{{ formatDate(ticket.date_creation) }}</span>
        </div>
        <div class="meta-cell" v-if="ticket.entity">
          <strong>Entité:</strong> <span>{{ ticket.entity.name }}</span>
        </div>
      </div>

      <div class="ticket-content-body">
        <h3>Description</h3>
        <div class="html-content" v-html="ticket.content"></div>
      </div>

      <hr class="separator" />

      <TicketItems :id_ticket="ticket.id" />

      <hr class="separator" />

      <TicketCosts :id_ticket="ticket.id" />
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import Ticket from '@/models/Assistances/Ticket.js'; // Ajustez le chemin
import TicketItems from './TicketItems.vue';
import TicketCosts from './TicketCosts.vue';

const id_ticket = defineModel();

const ticket = ref(null);
const loading = ref(true);
const error = ref(null);

const loadFullTicketData = async () => {
  if (!id_ticket) return;
  try {
    loading.value = true;
    error.value = null;
    console.log("Chargement des détails du ticket ID:", id_ticket);
    ticket.value = await Ticket.getById(Number(id_ticket.value));
  } catch (err) {
    console.error("Erreur fiche complète ticket:", err);
    error.value = "Impossible de récupérer les détails complets de ce ticket.";
  } finally {
    loading.value = false;
  }
};

const formatDate = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
};

onMounted(loadFullTicketData);
watch(() => id_ticket, loadFullTicketData);
</script>

<style scoped>
.ticket-card-container {
  max-width: 800px;
  margin: 20px auto;
  padding: 24px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  font-family: Arial, sans-serif;
}
.main-loading { text-align: center; font-style: italic; color: #4a5568; }
.error-box { background: #fff5f5; color: #c53030; padding: 12px; border-radius: 4px; }

.ticket-main-header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.ticket-id-tag { background: #4a5568; color: #fff; padding: 4px 8px; font-weight: bold; border-radius: 4px; }
.ticket-main-header h2 { margin: 0; color: #2d3748; }

.metadata-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  background: #f7fafc;
  padding: 14px;
  border-radius: 6px;
  margin-bottom: 20px;
}
.meta-cell { font-size: 0.9rem; color: #4a5568; }

.status-badge {
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: bold;
}
/* Style d'exemple pour un statut clos (6) */
.status-6 { background-color: #e2e8f0; color: #4a5568; }

.ticket-content-body { background: #fff; border: 1px solid #e2e8f0; padding: 15px; border-radius: 6px; }
.ticket-content-body h3 { margin-top: 0; color: #4a5568; border-bottom: 2px solid #edf2f7; padding-bottom: 6px; }
.html-content { color: #2d3748; line-height: 1.6; }

.separator { border: 0; height: 1px; background: #e2e8f0; margin: 24px 0; }
</style>