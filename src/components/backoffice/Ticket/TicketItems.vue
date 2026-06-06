<template>
  <div class="items-section">
    <h3>Éléments matériels associés</h3>

    <div v-if="loading" class="small-loading">Chargement des éléments...</div>
    <div v-else-if="items.length === 0" class="no-data-msg">Aucun matériel associé à ce ticket.</div>

    <ul v-else class="items-list">
      <li v-for="item in items" :key="item.id" class="item-li">
        <span class="item-badge">{{ item.itemtype }}</span>
        <span class="item-id">ID de l'élément : <strong>{{ item.items_id }}</strong></span>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import Item_Ticket from '@/models/Assistances/Item_Ticket.js'; // Ajustez le chemin

const props = defineProps({
  id_ticket: {
    type: [Number, String],
    required: true
  }
});

const items = ref([]);
const loading = ref(true);

const loadItems = async () => {
  if (!props.id_ticket) return;
  try {
    loading.value = true;
    items.value = await Item_Ticket.getByTicketId(props.id_ticket);
  } catch (err) {
    console.error("Erreur lors de la récupération des éléments associés:", err);
  } finally {
    loading.value = false;
  }
};

onMounted(loadItems);
watch(() => props.id_ticket, loadItems);
</script>

<style scoped>
.items-section { margin-top: 20px; }
.small-loading { font-style: italic; color: #666; }
.no-data-msg { color: #888; font-size: 0.9em; }
.items-list { list-style: none; padding: 0; }
.item-li {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #eef5fc;
  border-left: 4px solid #007bff;
  padding: 8px 12px;
  margin-bottom: 6px;
  border-radius: 0 4px 4px 0;
}
.item-badge {
  background: #007bff;
  color: #fff;
  font-size: 0.75rem;
  font-weight: bold;
  padding: 2px 6px;
  border-radius: 4px;
  text-transform: uppercase;
}
.item-id { color: #333; font-size: 0.9rem; }
</style>