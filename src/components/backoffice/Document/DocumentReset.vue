<template>
  <div class="reset-container">
    <h3>Réinitialisation Totale des Documents</h3>
    <p class="warning-text">⚠️ ATTENTION CRITIQUE : Cette action va supprimer DÉFINITIVEMENT TOUTES les liaisons (Document_Item) et TOUS les documents de la base de données, sans aucune exception.</p>

    <button 
      class="btn-danger-zone" 
      :disabled="chargement" 
      @click="confirmerEtPurgerTout"
    >
      {{ chargement ? 'Purge globale en cours...' : 'EFFACER TOUS LES DOCUMENTS ET LIAISONS SANS EXCEPTION' }}
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import Document from '@/models/Management/Document';
import Document_Item from '@/models/Management/Document_Item';

const chargement = ref(false);

const confirmerEtPurgerTout = async () => {
  const premiereConfirmation = confirm("Êtes-vous ABSOLUMENT sûr de vouloir vider TOUS les documents et leurs liaisons de l'application ? Cette opération est irréversible.");
  if (!premiereConfirmation) return;

  // Double sécurité identique à TicketCostReset
  const secondeConfirmation = confirm("⚠️ DERNIER AVERTISSEMENT : Vous allez effacer l'intégralité des fichiers physiques et des liaisons d'actifs. Confirmer la purge totale ?");
  if (!secondeConfirmation) return;

  chargement.value = true;
  try {
    // 1. Suppression des liaisons en premier pour éviter les contraintes d'intégrité de la BDD
    const totalItems = await Document_Item.resetAll();

    // 2. Suppression et purge des fichiers physiques
    const totalDocs = await Document.resetAll();

    if (totalItems === 0 && totalDocs === 0) {
      alert("Aucun document ni liaison n'a été trouvé dans la base de données. Elle est déjà vide !");
      return;
    }

    alert(`Opération réussie. Les ${totalItems} liaisons et ${totalDocs} documents ont été définitivement supprimés de la base de données.`);
  } catch (error) {
    alert("Une erreur générale est survenue lors du nettoyage global. Regardez les logs de la console.");
  } finally {
    chargement.value = false;
  }
};
</script>

<style scoped>
.reset-container {
  border: 2px solid #f56c6c;
  padding: 25px;
  border-radius: 8px;
  max-width: 500px;
  background-color: #fff5f5; /* Fond légèrement teinté rouge pour marquer la zone de danger */
  font-family: Arial, sans-serif;
}
.warning-text {
  color: #c45656;
  font-weight: bold;
  font-size: 0.95em;
  margin-bottom: 25px;
  line-height: 1.5;
}
.btn-danger-zone {
  background-color: #d90429;
  color: white;
  border: none;
  padding: 15px 20px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: bold;
  width: 100%;
  font-size: 1.05em;
  letter-spacing: 0.5px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  transition: background-color 0.2s, transform 0.1s;
}
.btn-danger-zone:hover:not(:disabled) {
  background-color: #ef233c;
  transform: translateY(-1px);
}
.btn-danger-zone:active:not(:disabled) {
  transform: translateY(1px);
}
.btn-danger-zone:disabled {
  background-color: #fbc4c4;
  color: #999;
  cursor: not-allowed;
  box-shadow: none;
}
</style>