
<script setup>
import { ref, watch } from 'vue';
import Cost from '@/models/Assistances/Cost';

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
    status.value = 'Réinitialisation des coûts en cours...';
    try {
      await resetAllCosts();
      status.value = 'Réinitialisation des coûts terminée';
    } catch (error) {
      status.value = 'Erreur lors de la réinitialisation des coûts';
      console.error('TicketCostReset:', error);
    } finally {
      running.value = false;
    }
  }
);

async function resetAllCosts() {
  const tousLesCouts = await Cost.getAll();
  if (tousLesCouts.length === 0) {
    status.value = 'Aucun coût trouvé.';
    return;
  }
  await Promise.all(
    tousLesCouts.map(cout => cout.purge().catch(err => console.error(`Erreur purge coût ${cout.id}:`, err)))
  );
}
</script>

<template>
  <div class="reset-container">
    <h3>Coûts</h3>
    <p class="module-description">Purge complète de toutes les données financières des tickets.</p>
    <p class="status-line">{{ status }}</p>
  </div>
</template>
