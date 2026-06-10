
<script setup>
import { ref, watch } from 'vue';
import Ticket from '@/models/Assistances/Ticket';

const props = defineProps({
  autoexecute: { type: Boolean, default: false },
  trigger: { type: Number, default: 0 }
});

const status = ref('Prêt');
const running = ref(false);

watch(
  () => [props.autoexecute, props.trigger],
  async ([autoexecute, trigger]) => {
    if (!autoexecute || trigger === 0 || running.value) return;
    running.value = true;
    status.value = 'Réinitialisation des tickets en cours...';
    try {
      await resetAllTickets();
      status.value = 'Réinitialisation des tickets terminée';
    } catch (error) {
      status.value = 'Erreur lors de la réinitialisation des tickets';
      console.error('TicketReset:', error);
    } finally {
      running.value = false;
    }
  }
);

async function resetAllTickets() {
  const tousLesTickets = await Ticket.getAll(false);
  if (tousLesTickets.length === 0) {
    status.value = 'Aucun ticket trouvé.';
    return;
  }
  await Promise.all(
    tousLesTickets.map(ticket => ticket.purge().catch(err => console.error(`Erreur purge ticket ${ticket.id}:`, err)))
  );
}
</script>

<template>
  <div class="reset-container">
    <h3>Tickets</h3>
    <p class="module-description">Purge complète de tous les tickets.</p>
    <p class="status-line">{{ status }}</p>
  </div>
</template>
