<template>
  <div class="reset-container">
    <h3>Nettoyage des Coûts de Ticket</h3>
    <p class="warning-text">⚠️ Attention : Tous les coûts liés au ticket renseigné seront définitivement supprimés (Purge physique).</p>

    <div class="input-group">
      <label for="ticket-id">ID du Ticket GLPI :</label>
      <input 
        type="number" 
        id="ticket-id" 
        v-model.number="ticketId" 
        placeholder="Ex: 42"
        :disabled="chargement"
      />
    </div>

    <button 
      class="btn-reset" 
      :disabled="!ticketId || chargement" 
      @click="confirmerEtPurgerCouts"
    >
      {{ chargement ? 'Purge des coûts...' : 'Purger définitivement les coûts de ce ticket' }}
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import Cost from '@/models/Assistances/Cost'; // Ajustez le chemin vers votre classe Cost.js

const ticketId = ref(null);
const chargement = ref(false);

const confirmerEtPurgerCouts = async () => {
  if (!ticketId.value) return;

  const messageConfirmation = `Êtes-vous sûr de vouloir supprimer DÉFINITIVEMENT TOUS les coûts associés au ticket n°${ticketId.value} ?\n\nCette action effacera les lignes financières en base de données de manière irréversible.`;
  
  if (!confirm(messageConfirmation)) return;

  chargement.value = true;
  try {
    // 1. Récupération des coûts associés au ticket renseigné
    const coutsAssocies = await Cost.getByTicketId(ticketId.value);

    if (coutsAssocies.length === 0) {
      alert(`Aucun coût trouvé pour le ticket n°${ticketId.value}.`);
      return;
    }

    console.log(`${coutsAssocies.length} ligne(s) de coût va/vont être supprimée(s)...`);

    // 2. Purge en parallèle de chaque coût trouvé
    await Promise.all(
      coutsAssocies.map(cout => 
        cout.purge().catch(err => console.error(`Erreur sur le coût ID ${cout.id}:`, err))
      )
    );

    alert(`Tous les coûts du ticket n°${ticketId.value} ont été purgés.`);
    ticketId.value = null; // Réinitialise le champ de saisie
  } catch (error) {
    alert("Une erreur est survenue lors de la suppression des coûts. Vérifiez la console.");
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
  margin-bottom: 20px;
  line-height: 1.4;
}
.input-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
}
.input-group label {
  font-weight: bold;
  font-size: 0.9em;
  color: #606266;
}
.input-group input {
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 1em;
  outline: none;
}
.input-group input:focus {
  border-color: #409eff;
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