<template>
  <div class="timeline-container">
    <!-- <h3>Historique des échanges</h3> -->

    <div v-if="loading" class="timeline-loading">
      Chargement de la discussion...
    </div>
    
    <div v-else-if="timelineItems.length === 0" class="timeline-empty">
      Aucun échange enregistré sur ce ticket.
    </div>

    <div v-else class="timeline-thread">
      <div 
        v-for="item in timelineItems" 
        :key="`${item.type}-${item.id}`"
        class="timeline-row"
        :class="{ 'row-me': item.user.name === 'glpi', 'row-system': item.type !== 'Followup' }"
      >
        <div class="avatar-badge">
          {{ item.user.name ? item.user.name.substring(0, 2).toUpperCase() : 'SYS' }}
        </div>

        <div class="message-bubble">
          <div class="message-meta">
            <span class="meta-author">{{ item.user.name }}</span>
            <span class="meta-date">{{ formatMetaDate(item.date) }}</span>
            <span v-if="item.request_type" class="meta-source">{{ item.request_type }}</span>
          </div>

          <div class="message-content" v-html="item.content"></div>
          
          <div v-if="item.is_private" class="private-indicator">
            🔒 Privé (Techniciens uniquement)
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import Timeline from '@/models/Assistances/Timeline.js'; // Ajustez votre chemin d'accès

const props = defineProps({
  id_ticket: {
    type: [Number, String],
    required: true
  }
});

const timelineItems = ref([]);
const loading = ref(true);

const loadTimeline = async () => {
  if (!props.id_ticket) return;
  try {
    loading.value = true;
    timelineItems.value = await Timeline.getByTicketId(props.id_ticket);
  } catch (err) {
    console.error("Erreur lors du chargement de la timeline du composant:", err);
  } finally {
    loading.value = false;
  }
};

// Formatage de la date identique aux libellés GLPI (ex: "Créé le 11/06/2026 à 20:16")
const formatMetaDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return `le ${date.toLocaleDateString('fr-FR')} à ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
};

onMounted(loadTimeline);
watch(() => props.id_ticket, loadTimeline);
</script>

<style scoped>
.timeline-container {
  margin-top: 25px;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.timeline-container h3 {
  font-size: 1.1rem;
  color: #1e293b;
  margin-bottom: 15px;
  font-weight: 600;
}

.timeline-loading {
  font-style: italic;
  color: #64748b;
  font-size: 0.9rem;
}

.timeline-empty {
  color: #94a3b8;
  font-size: 0.9rem;
  padding: 10px 0;
}

.timeline-thread {
  display: flex;
  flex-direction: column;
  gap: 16px;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px;
  max-height: 600px;
  overflow-y: auto;
}

/* Structure globale d'une ligne de message */
.timeline-row {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  max-width: 80%;
  align-self: flex-start; /* Par défaut aligné à gauche */
}

/* Style si le message vient de moi (glpi) */
.timeline-row.row-me {
  align-self: flex-end; /* Aligné à droite */
  flex-direction: row-reverse;
}

/* Style pour les notifications système ou changements d'états */
.timeline-row.row-system {
  align-self: center;
  max-width: 100%;
}
.timeline-row.row-system .message-bubble {
  background-color: #f1f5f9;
  border-color: #cbd5e1;
  color: #475569;
}
.timeline-row.row-system .avatar-badge {
  background: #64748b;
}

/* Avatar circulaire */
.avatar-badge {
  width: 35px;
  height: 35px;
  border-radius: 50%;
  background: #e2e8f0;
  color: #475569;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.78rem;
  font-weight: 700;
  flex-shrink: 0;
  border: 1px solid #cbd5e1;
}

.row-me .avatar-badge {
  background: #f87171; /* Couleur distincte pour l'utilisateur principal */
  color: #ffffff;
  border-color: #ef4444;
}

/* Bulles de conversation */
.message-bubble {
  background-color: #f8fafc; /* Fond gris clair pour les correspondants */
  border: 1px solid #e2e8f0;
  border-radius: 0 12px 12px 12px;
  padding: 12px 14px;
  position: relative;
  box-shadow: 0 1px 2px rgba(0,0,0,0.02);
}

.row-me .message-bubble {
  background-color: #f0fdf4; /* Fond vert très clair (identique à votre capture GLPI) */
  border-color: #bbf7d0;
  border-radius: 12px 0 12px 12px;
}

/* Métadonnées au-dessus du texte */
.message-meta {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 0.75rem;
  color: #64748b;
  margin-bottom: 6px;
  flex-wrap: wrap;
}

.meta-author {
  font-weight: 700;
  color: #334155;
}

.meta-date {
  color: #94a3b8;
}

.meta-source {
  background-color: #e0f2fe;
  color: #0369a1;
  padding: 1px 6px;
  border-radius: 4px;
  font-weight: 600;
}

/* Style de paragraphe injecté par le v-html */
.message-content {
  font-size: 0.9rem;
  color: #334155;
  line-height: 1.4;
  word-break: break-word;
}
:deep(.message-content p) {
  margin: 0;
}

/* Indicateur privé */
.private-indicator {
  margin-top: 6px;
  font-size: 0.72rem;
  color: #b45309;
  font-weight: 600;
}
</style>