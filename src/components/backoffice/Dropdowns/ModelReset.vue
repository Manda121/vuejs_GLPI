<script setup>
import { ref, watch } from 'vue';
import Model from '@/models/Dropdowns/Models';

const props = defineProps({
  autoexecute: { type: Boolean, default: false },
  trigger: { type: Number, default: 0 }
});

const status = ref('Prêt');
const running = ref(false);
const assetTypes = ['Computer', 'Monitor', 'NetworkEquipment', 'Printer', 'Peripheral'];

watch(
  () => [props.autoexecute, props.trigger],
  async ([autoexecute, trigger]) => {
    if (!autoexecute || trigger === 0 || running.value) return;
    running.value = true;
    status.value = 'Réinitialisation des modèles en cours...';
    try {
      await resetAllModels();
      status.value = 'Réinitialisation des modèles terminée';
    } catch (error) {
      status.value = 'Erreur lors de la réinitialisation des modèles';
      console.error('ModelReset:', error);
    } finally {
      running.value = false;
    }
  }
);

async function resetAllModels() {
  let anyFound = false;
  for (const itemtype of assetTypes) {
    const modeles = await Model.getAllByType(itemtype);
    if (!modeles || modeles.length === 0) continue;
    anyFound = true;
    await Promise.all(
      modeles.map(modele => modele.purge().catch(err => console.error(`Erreur purge modèle ${itemtype}:`, err)))
    );
  }
  if (!anyFound) {
    status.value = 'Aucun modèle trouvé.';
  }
}
</script>

<template>
  <div class="reset-container">
    <h3>Modèles</h3>
    <p class="module-description">Purge complète de tous les modèles (dropdowns).</p>
    <p class="status-line">{{ status }}</p>
  </div>
</template>