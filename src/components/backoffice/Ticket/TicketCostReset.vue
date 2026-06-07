<template>
  <div class="reset-container">
    <h3>Réinitialisation Totale des Coûts</h3>
    <p class="warning-text">⚠️ ATTENTION CRITIQUE : Cette action va supprimer DÉFINITIVEMENT TOUS les coûts de TOUS les tickets de la base de données, sans aucune exception.</p>

    <button 
      class="btn-danger-zone" 
      :disabled="chargement" 
      @click="confirmerEtPurgerTout"
    >
      {{ chargement ? 'Purge globale en cours...' : 'EFFACER TOUS LES COÛTS SANS EXCEPTION' }}
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import Cost from '@/models/Assistances/Cost'; // Ajustez le chemin vers votre classe Cost.js

const chargement = ref(false);

const confirmerEtPurgerTout = async () => {
  const premiereConfirmation = confirm("Êtes-vous ABSOLUMENT sûr de vouloir vider TOUS les coûts de l'application ? Cette opération est irréversible.");
  if (!premiereConfirmation) return;

  // Double sécurité pour éviter les clics accidentels vu la dangerosité de l'action
  const secondeConfirmation = confirm("⚠️ DERNIER AVERTISSEMENT : Vous allez effacer l'intégralité des données financières des tickets. Confirmer la purge totale ?");
  if (!secondeConfirmation) return;

  chargement.value = true;
  try {
    // 1. Récupération de absolument tous les coûts existants
    const tousLesCouts = await Cost.getAll();

    if (tousLesCouts.length === 0) {
      alert("Aucun coût n'a été trouvé dans la base de données. Elle est déjà vide !");
      return;
    }

    console.log(`Initialisation de la purge massive de ${tousLesCouts.length} lignes de coûts...`);

    // 2. Traitement par lot et purge en parallèle de tous les éléments
    await Promise.all(
      tousLesCouts.map(cout => 
        cout.purge().catch(err => console.error(`Échec de purge sur le coût global ID ${cout.id}:`, err))
      )
    );

    alert(`Opération réussie. Les ${tousLesCouts.length} coûts ont été définitivement supprimés de la base de données.`);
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