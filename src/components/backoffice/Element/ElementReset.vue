
<script setup>
import { ref, watch } from 'vue';
import { Global } from '@/models/Assets/Global.js';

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
    status.value = 'Réinitialisation des actifs en cours...';
    try {
      await resetAll();
      status.value = 'Réinitialisation des actifs terminée';
    } catch (error) {
      status.value = 'Erreur lors de la réinitialisation des actifs';
      console.error('ElementReset:', error);
    } finally {
      running.value = false;
    }
  }
);

async function resetAll() {
  const tousLesElements = await Global.getAll(false);
  if (tousLesElements.length === 0) {
    status.value = 'Aucun élément trouvé.';
    return;
  }
  await Promise.all(
    tousLesElements.map(item => item.purge().catch(err => console.error(`Erreur purge élément ${item.id || item._id || 'unknown'}:`, err)))
  );
}
</script>

<template>
  <div class="reset-container">
    <h3>Actifs</h3>
    <p class="module-description">Purge complète de tous les actifs GLPI.</p>
    <p class="status-line">{{ status }}</p>
  </div>
</template>
