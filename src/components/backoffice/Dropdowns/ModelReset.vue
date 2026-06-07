<template>
  <div class="reset-container">
    <h3>Réinitialisation des Modèles d'éléments</h3>
    <p class="warning-text">⚠️ Attention : Tous les modèles (Dropdowns) associés aux types cochés seront définitivement supprimés de GLPI.</p>

    <div class="actions-rapides">
      <button @click="cocherTout">Tout cocher</button>
      <button @click="decocherTout">Tout décocher</button>
    </div>

    <div class="checkbox-group">
      <div v-for="type in typesDisponibles" :key="type.value" class="checkbox-item">
        <input 
          type="checkbox" 
          :id="'model-' + type.value" 
          :value="type.value" 
          v-model="typesSelectionnes"
        />
        <label :for="'model-' + type.value">{{ type.label }}</label>
      </div>
    </div>

    <button 
      class="btn-reset" 
      :disabled="typesSelectionnes.length === 0 || chargement" 
      @click="confirmerEtPurgerModeles"
    >
      {{ chargement ? 'Purge en cours...' : 'Purger définitivement les modèles sélectionnés' }}
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import Model from '@/models/Dropdowns/Models'; // Ajustez le chemin vers votre classe Model.js

// Types d'actifs GLPI qui possèdent une table de modèles (...Model)
const typesDisponibles = [
  { label: 'Modèles d\'Ordinateurs (ComputerModel)', value: 'Computer' },
  { label: 'Modèles de Moniteurs (MonitorModel)', value: 'Monitor' },
  { label: 'Modèles de Matériels Réseau (NetworkEquipmentModel)', value: 'NetworkEquipment' },
  { label: 'Modèles d\'Imprimantes (PrinterModel)', value: 'Printer' },
  { label: 'Modèles de Périphériques (PeripheralModel)', value: 'Peripheral' }
];

const typesSelectionnes = ref([]);
const chargement = ref(false);

const cocherTout = () => {
  typesSelectionnes.value = typesDisponibles.map(t => t.value);
};

const decocherTout = () => {
  typesSelectionnes.value = [];
};

const confirmerEtPurgerModeles = async () => {
  const messageConfirmation = `Êtes-vous ABSOLUMENT sûr de vouloir supprimer DÉFINITIVEMENT TOUS les modèles pour les types sélectionnés [ ${typesSelectionnes.value.join(', ')} ] ?\n\nCette action videra les tables de dictionnaires (Dropdowns) et est irréversible.`;
  
  if (!confirm(messageConfirmation)) return;

  chargement.value = true;
  try {
    // Boucle sur chaque type sélectionné par l'utilisateur
    for (const itemtype of typesSelectionnes.value) {
      console.log(`Récupération des modèles pour le type : ${itemtype}...`);
      
      // 1. Récupérer tous les modèles de ce type
      const modeles = await Model.getAllByType(itemtype);

      if (modeles.length > 0) {
        console.log(`Purge de ${modeles.length} modèle(s) pour le type ${itemtype}`);
        
        // 2. Les purger tous en parallèle
        await Promise.all(
          modeles.map(modele => 
            modele.purge().catch(err => console.error(err))
          )
        );
      } else {
        console.log(`Aucun modèle trouvé pour le type ${itemtype}`);
      }
    }

    alert("La purge des modèles sélectionnés a été complétée.");
    typesSelectionnes.value = [];
  } catch (error) {
    alert("Une erreur est survenue lors de la suppression des modèles. Vérifiez la console.");
  } finally {
    chargement.value = false;
  }
};
</script>

<style scoped>
.reset-container {
  border: 1px solid #dcdfe6;
  padding: 20px;
  border-radius: 8px;
  max-width: 500px;
  background-color: #fff;
  font-family: Arial, sans-serif;
}
.warning-text {
  color: #f56c6c;
  font-size: 0.9em;
  margin-bottom: 15px;
  line-height: 1.4;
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
  font-size: 0.85em;
}
.actions-rapides button:hover {
  background-color: #f5f7fa;
}
.checkbox-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}
.checkbox-item {
  display: flex;
  align-items: center;
  gap: 10px;
}
.checkbox-item label {
  cursor: pointer;
  user-select: none;
}
.btn-reset {
  background-color: #f56c6c;
  color: white;
  border: none;
  padding: 12px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  width: 100%;
  font-size: 1em;
  transition: background-color 0.2s;
}
.btn-reset:hover:not(:disabled) {
  background-color: #dd6161;
}
.btn-reset:disabled {
  background-color: #fab6b6;
  cursor: not-allowed;
}
</style>