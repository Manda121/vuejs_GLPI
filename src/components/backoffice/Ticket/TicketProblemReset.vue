<template>
  <div class="reset-container">
    <h3>Réinitialisation des Problèmes GLPI</h3>
    <p class="warning-text">⚠️ Attention : Les problèmes ayant les statuts cochés seront définitivement purgés de la base de données.</p>

    <div class="actions-rapides">
      <button @click="cocherTout">Tout cocher</button>
      <button @click="decocherTout">Tout décocher</button>
    </div>

    <div class="checkbox-group">
      <div v-for="statut in statutsDisponibles" :key="statut.id" class="checkbox-item">
        <input 
          type="checkbox" 
          :id="'statut-prob-' + statut.id" 
          :value="statut.id" 
          v-model="statutsSelectionnes"
        />
        <label :for="'statut-prob-' + statut.id">
          <span class="badge" :style="{ backgroundColor: statut.color }"></span>
          {{ statut.label }}
        </label>
      </div>
    </div>

    <button 
      class="btn-reset" 
      :disabled="statutsSelectionnes.length === 0 || chargement" 
      @click="confirmerEtReinitialiser"
    >
      {{ chargement ? 'Purge en cours...' : 'Purger définitivement les problèmes sélectionnés' }}
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import Problem from '@/models/Assistances/Problem'; // Ajustez le chemin vers votre classe Problem.js

// Liste des statuts standards des Problèmes dans GLPI
const statutsDisponibles = [
  { id: 1, label: 'Nouveau', color: '#ff4d4f' },
  { id: 2, label: 'Accepté', color: '#1890ff' },
  { id: 3, label: 'Observé', color: '#722ed1' },
  { id: 4, label: 'En attente', color: '#faad14' },
  { id: 5, label: 'Résolu', color: '#52c41a' },
  { id: 6, label: 'Clos', color: '#000000' }
];

const statutsSelectionnes = ref([]);
const chargement = ref(false);

// Fonctions de sélection rapide
const cocherTout = () => {
  statutsSelectionnes.value = statutsDisponibles.map(s => s.id);
};

const decocherTout = () => {
  statutsSelectionnes.value = [];
};

// Fonction principale de déclenchement de la réinitialisation
const confirmerEtReinitialiser = async () => {
  const nomsStatuts = statutsDisponibles
    .filter(s => statutsSelectionnes.value.includes(s.id))
    .map(s => s.label)
    .join(', ');

  const messageConfirmation = `Êtes-vous ABSOLUMENT sûr de vouloir supprimer DÉFINITIVEMENT tous les problèmes avec le statut [ ${nomsStatuts} ] ?\n\nCette action est irréversible et supprimera également les liaisons en base de données.`;
  
  if (!confirm(messageConfirmation)) return;

  chargement.value = true;
  try {
    await resetAllProblems(statutsSelectionnes.value);
    alert("La purge des problèmes a été effectuée avec succès.");
    statutsSelectionnes.value = []; 
  } catch (error) {
    alert("Une erreur est survenue lors de la suppression définitive. Vérifiez la console.");
  } finally {
    chargement.value = false;
  }
};

/**
 * Logique de traitement par lot pour la suppression définitive des problèmes
 */
async function resetAllProblems(statuses_id) {
  // 1. Récupération de tous les problèmes
  const tousLesProblemes = await Problem.getAll();

  // 2. Filtrage selon les IDs sélectionnés
  const problemesASupprimer = tousLesProblemes.filter(probleme => {
    const currentStatus = typeof probleme.status === 'object' && probleme.status !== null 
      ? probleme.status.id 
      : probleme.status;
    
    return statuses_id.includes(Number(currentStatus));
  });

  if (problemesASupprimer.length === 0) {
    alert("Aucun problème trouvé pour les statuts sélectionnés.");
    return;
  }

  // 3. Purge asynchrone en parallèle via la méthode .purge() de l'instance
  await Promise.all(
    problemesASupprimer.map(probleme => 
      probleme.purge().catch(err => console.error(`Erreur sur le problème ${probleme.id}:`, err))
    )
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
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}
.badge {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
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