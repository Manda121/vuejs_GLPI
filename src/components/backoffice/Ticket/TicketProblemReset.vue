
<script setup>
import { ref, watch } from 'vue';
import Problem from '@/models/Assistances/Problem';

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
    status.value = 'Réinitialisation des problèmes en cours...';
    try {
      await resetAllProblems();
      status.value = 'Réinitialisation des problèmes terminée';
    } catch (error) {
      status.value = 'Erreur lors de la réinitialisation des problèmes';
      console.error('TicketProblemReset:', error);
    } finally {
      running.value = false;
    }
  }
);

async function resetAllProblems() {
  const tousLesProblemes = await Problem.getAll();
  if (tousLesProblemes.length === 0) {
    status.value = 'Aucun problème trouvé.';
    return;
  }
  await Promise.all(
    tousLesProblemes.map(probleme => probleme.purge().catch(err => console.error(`Erreur purge problème ${probleme.id}:`, err)))
  );
}
</script>

<template>
  <div class="reset-container">
    <h3>Problèmes</h3>
    <p class="module-description">Purge complète de tous les problèmes enregistrés.</p>
    <p class="status-line">{{ status }}</p>
  </div>
</template>
