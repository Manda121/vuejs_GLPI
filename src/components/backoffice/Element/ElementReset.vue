<template>
  <div class="reset-container">
    <h3>Réinitialisation des Actifs Globaux</h3>
    <p class="warning-text">⚠️ Attention : Les éléments cochés seront définitivement supprimés de GLPI (Purge).</p>

    <div class="actions-rapides">
      <button @click="cocherTout">Tout cocher</button>
      <button @click="decocherTout">Tout décocher</button>
    </div>

    <div class="checkbox-group">
      <div v-for="type in typesDisponibles" :key="type.value" class="checkbox-item">
        <input 
          type="checkbox" 
          :id="type.value" 
          :value="type.value" 
          v-model="typesSelectionnes"
        />
        <label :for="type.value">{{ type.label }}</label>
      </div>
    </div>

    <button 
      class="btn-reset" 
      :disabled="typesSelectionnes.length === 0 || chargement" 
      @click="confirmerEtReinitialiser"
    >
      {{ chargement ? 'Suppression en cours...' : 'Réinitialiser les types sélectionnés' }}
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { Global } from '@/models/Assets/Global.js'; // Ajustez le chemin vers votre classe

// Liste des types d'éléments GLPI que vous souhaitez proposer
const typesDisponibles = [
  { label: 'Ordinateurs (Computer)', value: 'Computer' },
  { label: 'Moniteurs (Monitor)', value: 'Monitor' },
  { label: 'Logiciels (Software)', value: 'Software' },
  { label: 'Matériels Réseau (NetworkEquipment)', value: 'NetworkEquipment' },
  { label: 'Imprimantes (Printer)', value: 'Printer' },
  { label: 'Périphériques (Peripheral)', value: 'Peripheral' }
];

const typesSelectionnes = ref([]);
const chargement = ref(false);

// Fonctions utilitaires de sélection
const cocherTout = () => {
  typesSelectionnes.value = typesDisponibles.map(t => t.value);
};

const decocherTout = () => {
  typesSelectionnes.value = [];
};

// Intégration de la fonction de réinitialisation
const confirmerEtReinitialiser = async () => {
  const messageConfirmation = `Êtes-vous ABSOLUMENT sûr de vouloir supprimer définitivement TOUS les éléments de type [ ${typesSelectionnes.value.join(', ')} ] ? Cette action est irréversible.`;
  
  if (!confirm(messageConfirmation)) return;

  chargement.value = true;
  try {
    // Appel de la logique de suppression
    console.log("Types sélectionnés pour réinitialisation :", typesSelectionnes.value);
    await resetAll(typesSelectionnes.value);
    alert("La réinitialisation a été effectuée.");
    typesSelectionnes.value = []; // Vider la sélection après succès
  } catch (error) {
    alert("Une erreur est survenue lors de la suppression. Vérifiez la console.", error);
    console.error("Erreur lors de la réinitialisation :", error);
  } finally {
    chargement.value = false;
  }
};

// Intégration de la fonction vue plus haut
async function resetAll(elements_type) {
  const tousLesElements = await Global.getAll(false);
  const elementsASupprimer = tousLesElements.filter(item => elements_type.includes(item._itemtype));
  
  await Promise.all(
    elementsASupprimer.map(item => item.purge().catch(err => console.error(err)))
  );
}
</script>

<style scoped>
.reset-container {
  border: 1px solid #dcdfe6;
  padding: 20px;
  border-radius: 8px;
  max-width: 500px;
  background-color: #fff;
}
.warning-text {
  color: #f56c6c;
  font-size: 0.9em;
  margin-bottom: 15px;
}
.actions-rapides {
  margin-bottom: 15px;
}
.actions-rapides button {
  margin-right: 10px;
  background: none;
  border: 1px solid #dcdfe6;
  padding: 5px 10px;
  cursor: pointer;
  border-radius: 4px;
}
.checkbox-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
}
.checkbox-item {
  display: flex;
  align-items: center;
  gap: 8px;
}
.btn-reset {
  background-color: #f56c6c;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  width: 100%;
}
.btn-reset:disabled {
  background-color: #fab6b6;
  cursor: not-allowed;
}
</style>