<template>
  <div class="ticket-card-container">
    <button @click="id_ticket = null" v-if="id_ticket">✕ Fermer</button>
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
        
        <div class="description-thread-wrapper">
          <div class="description-row">
            <div class="avatar-badge-creator">
              {{ ticket.user_recipient?.name ? ticket.user_recipient.name.substring(0, 2).toUpperCase() : 'DM' }}
            </div>

            <div class="description-bubble">
              <div class="description-meta">
                <span class="meta-author">{{ ticket.user_recipient?.name || 'Demandeur' }}</span>
                <span class="meta-date">le {{ formatDate(ticket.date_creation) }}</span>
              </div>
              
              <div class="html-content" v-html="ticket.content || '<i>Aucune description fournie.</i>'"></div>
            </div>
          </div>
        </div>
      </div>

      <hr class="separator" />

      <TicketTimeline :id_ticket="ticket.id" />

      <hr class="separator" />

      <TicketItems :id_ticket="ticket.id" />

      <hr class="separator" />

      <TicketCosts :id_ticket="ticket.id" />
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import Ticket from '@/models/Assistances/Ticket.js';
import TicketItems from './TicketItems.vue';
import TicketCosts from './TicketCosts.vue';
import TicketTimeline from './TicketTimeline.vue';

const id_ticket = defineModel();

const ticket = ref(null);
const loading = ref(true);
const error = ref(null);

const loadFullTicketData = async () => {
  if (!id_ticket.value) return;
  try {
    loading.value = true;
    error.value = null;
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

// Correction de la surveillance de la ref de defineModel (surveiller id_ticket.value ou une fonction getter)
watch(() => id_ticket.value, loadFullTicketData);
</script>

<style scoped>
.ticket-card-container {
  max-width: 800px;
  margin: 20px auto;
  padding: 24px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  position: relative;
}

.close-btn {
  position: absolute;
  top: 20px;
  right: 24px;
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  color: #64748b;
  transition: all 0.2s;
}
.close-btn:hover {
  background: #fee2e2;
  color: #ef4444;
  border-color: #fca5a5;
}

.main-loading { text-align: center; font-style: italic; color: #64748b; padding: 40px 0; }
.error-box { background: #fff5f5; color: #c53030; padding: 12px; border-radius: 4px; }

.ticket-main-header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; padding-right: 100px; }
.ticket-id-tag { background: #334155; color: #fff; padding: 4px 10px; font-weight: bold; border-radius: 6px; font-size: 0.9rem; }
.ticket-main-header h2 { margin: 0; color: #1e293b; font-size: 1.4rem; font-weight: 600; }

.metadata-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  background: #f8fafc;
  padding: 14px;
  border-radius: 8px;
  margin-bottom: 24px;
  border: 1px solid #f1f5f9;
}
.meta-cell { font-size: 0.88rem; color: #475569; }

.status-badge {
  padding: 3px 8px;
  border-radius: 12px;
  font-size: 0.78rem;
  font-weight: 700;
}
.status-6 { background-color: #e2e8f0; color: #475569; }

/* --- Nouvelle Structure pour le Fil de la Description Initiale --- */
.ticket-content-body {
  margin-top: 10px;
}
.ticket-content-body h3 {
  font-size: 1.05rem;
  color: #1e293b;
  margin-bottom: 12px;
  font-weight: 600;
}

.description-thread-wrapper {
  background: #fafafa;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
}

.description-row {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

/* Badge Avatar personnalisé pour le créateur */
.avatar-badge-creator {
  width: 35px;
  height: 35px;
  border-radius: 50%;
  background: #3b82f6; /* Bleu distinctif pour le différencier de la bulle 'glpi' */
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8rem;
  font-weight: 700;
  flex-shrink: 0;
  border: 1px solid #2563eb;
}

/* Bulle de conversation stylisée pour la description */
.description-bubble {
  background-color: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 0 12px 12px 12px;
  padding: 14px;
  flex-grow: 1;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
}

.description-meta {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 0.75rem;
  color: #64748b;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.description-meta .meta-author {
  font-weight: 700;
  color: #1e293b;
}

.description-meta .meta-date {
  color: #94a3b8;
}

/* Badge indicatif "Message d'ouverture" */
.meta-badge-origin {
  background-color: #f1f5f9;
  color: #475569;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: 600;
  border: 1px solid #e2e8f0;
  text-transform: uppercase;
  font-size: 0.7rem;
}

.html-content {
  color: #334155;
  line-height: 1.5;
  font-size: 0.92rem;
}

.separator { border: 0; height: 1px; background: #e2e8f0; margin: 24px 0; }
</style>