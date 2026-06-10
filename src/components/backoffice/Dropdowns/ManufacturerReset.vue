
<script setup>
import { ref, watch } from 'vue';
import Manufacturer from '@/models/Dropdowns/Manufacturer';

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
    status.value = 'Réinitialisation des fabricants en cours...';
    try {
      await resetAllManufacturers();
      status.value = 'Réinitialisation des fabricants terminée';
    } catch (error) {
      status.value = 'Erreur lors de la réinitialisation des fabricants';
      console.error('ManufacturerReset:', error);
    } finally {
      running.value = false;
    }
  }
);

async function resetAllManufacturers() {
  const tousLesFabricants = await Manufacturer.getAll();
  if (tousLesFabricants.length === 0) {
    status.value = 'Aucun fabricant trouvé.';
    return;
  }
  await Promise.all(
    tousLesFabricants.map(fabricant => fabricant.purge().catch(err => console.error(`Erreur purge fabricant ${fabricant.id}:`, err)))
  );
}
</script>

<template>
  <div class="reset-container">
    <h3>Fabricants</h3>
    <p class="module-description">Purge complète de tous les fabricants.</p>
    <p class="status-line">{{ status }}</p>
  </div>
</template>
