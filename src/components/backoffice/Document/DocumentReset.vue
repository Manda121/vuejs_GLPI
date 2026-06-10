
<script setup>
import { ref, watch } from 'vue';
import Document from '@/models/Management/Document';
import Document_Item from '@/models/Management/Document_Item';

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
    status.value = 'Réinitialisation des documents en cours...';
    try {
      await resetAllDocuments();
      status.value = 'Réinitialisation des documents terminée';
    } catch (error) {
      status.value = 'Erreur lors de la réinitialisation des documents';
      console.error('DocumentReset:', error);
    } finally {
      running.value = false;
    }
  }
);

async function resetAllDocuments() {
  const totalItems = await Document_Item.resetAll();
  const totalDocs = await Document.resetAll();
  if (totalItems === 0 && totalDocs === 0) {
    status.value = 'Aucun document ni liaison trouvé.';
  }
}
</script>

<template>
  <div class="reset-container">
    <h3>Documents</h3>
    <p class="module-description">Purge complète de tous les documents et de leurs liaisons.</p>
    <p class="status-line">{{ status }}</p>
  </div>
</template>
