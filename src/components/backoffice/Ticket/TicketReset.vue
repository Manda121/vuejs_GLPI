<template>
  <div class="reset-container">
    <h3>Réinitialisation des Tickets GLPI</h3>
    <p class="warning-text">⚠️ Attention : Les tickets ayant les statuts cochés seront définitivement purgés de la base de données.</p>

    <!-- Options de sélection globale -->
    <div class="actions-rapides">
      <button @click="cocherTout">Tout cocher</button>
      <button @click="decocherTout">Tout décocher</button>
    </div>

    <!-- Liste des cases à cocher par Statut -->
    <div class="checkbox-group">
      <div v-for="statut in statutsDisponibles" :key="statut.id" class="checkbox-item">
        <input 
          type="checkbox" 
          :id="'statut-' + statut.id" 
          :value="statut.id" 
          v-model="statutsSelectionnes"
        />
        <label :for="'statut-' + statut.id">
          <span class="badge" :style="{ backgroundColor: statut.color }"></span>
          {{ statut.label }}
        </label>
      </div>
    </div>

    <!-- Bouton d'action -->
    <button 
      class="btn-reset" 
      :disabled="statutsSelectionnes.length === 0 || chargement" 
      @click="confirmerEtReinitialiser"
    >
      {{ chargement ? 'Purge en cours...' : 'Purger définitivement les tickets sélectionnés' }}
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import Ticket from '@/models/Assistances/Ticket'; // Ajustez le chemin vers votre classe Ticket.js

// Liste des statuts standards de GLPI avec leurs IDs officiels
const statutsDisponibles = [
  { id: 1, label: 'Nouveau', color: '#ff4d4f' },
  { id: 2, label: 'En cours (Assigné)', color: '#1890ff' },
  { id: 3, label: 'En cours (Planifié)', color: '#722ed1' },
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

// Fonction principale de gestion du clic
const confirmerEtReinitialiser = async () => {
  // Récupérer les labels pour le message d'alerte
  const nomsStatuts = statutsDisponibles
    .filter(s => statutsSelectionnes.value.includes(s.id))
    .map(s => s.label)
    .join(', ');

  const messageConfirmation = `Êtes-vous ABSOLUMENT sûr de vouloir supprimer DÉFINITIVEMENT tous les tickets avec le statut [ ${nomsStatuts} ] ?\n\nCette action va nettoyer la base de données et est irréversible.`;
  
  if (!confirm(messageConfirmation)) return;

  chargement.value = true;
  try {
    // Exécution de la fonction resetAllTickets
    await resetAllTickets(statutsSelectionnes.value);
    alert("La purge des tickets a été effectuée avec succès.");
    statutsSelectionnes.value = []; // Réinitialise les cases cochées
  } catch (error) {
    alert("Une erreur est survenue lors de la suppression définitive. Vérifiez la console de développement.");
  } finally {
    chargement.value = false;
  }
};

/**
 * Logique de récupération et de purge des tickets par lot
 */
async function resetAllTickets(statuses_id) {
  // 1. Récupération de tous les tickets
  const tousLesTickets = await Ticket.getAll(false);

  // 2. Filtrage selon les IDs de statuts sélectionnés
  const ticketsASupprimer = tousLesTickets.filter(ticket => {
    const currentStatus = typeof ticket.status === 'object' && ticket.status !== null 
      ? ticket.status.id 
      : ticket.status;
    
    return statuses_id.includes(Number(currentStatus));
  });

  if (ticketsASupprimer.length === 0) {
    alert("Aucun ticket trouvé pour les statuts sélectionnés.");
    return;
  }

  // 3. Lancement des purges en parallèle avec la méthode .purge() de la classe Ticket
  await Promise.all(
    ticketsASupprimer.map(ticket => 
      ticket.purge().catch(err => console.error(`Erreur sur le ticket ${ticket.id}:`, err))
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