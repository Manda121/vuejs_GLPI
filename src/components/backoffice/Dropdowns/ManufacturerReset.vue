<template>
  <div class="reset-container">
    <h3>Réinitialisation Totale des Fabricants</h3>
    <p class="warning-text">⚠️ ATTENTION : Cette action va supprimer DÉFINITIVEMENT TOUS les fabricants (Manufacturers) de la base de données, sans aucune exception.</p>

    <button 
      class="btn-danger-zone" 
      :disabled="chargement" 
      @click="confirmerEtPurgerFabricants"
    >
      {{ chargement ? 'Purge globale en cours...' : 'EFFACER TOUS LES FABRICANTS SANS EXCEPTION' }}
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import Manufacturer from '@/models/Dropdowns/Manufacturer'; // Ajustez le chemin vers votre classe Manufacturer.js

const chargement = ref(false);

const confirmerEtPurgerFabricants = async () => {
  const premiereConfirmation = confirm("Êtes-vous ABSOLUMENT sûr de vouloir vider TOUS les fabricants ? Cette opération est irréversible.");
  if (!premiereConfirmation) return;

  const secondeConfirmation = confirm("⚠️ DERNIER AVERTISSEMENT : Vous allez effacer l'intégralité des données des fabricants. Confirmer la purge totale ?");
  if (!secondeConfirmation) return;

  chargement.value = true;
  try {
    // 1. Récupération de l'ensemble des fabricants
    const tousLesFabricants = await Manufacturer.getAll();

    if (tousLesFabricants.length === 0) {
      alert("Aucun fabricant n'a été trouvé dans la base de données.");
      return;
    }

    console.log(`Initialisation de la purge massive de ${tousLesFabricants.length} fabricant(s)...`);

    // 2. Exécution des purges physiques en parallèle
    await Promise.all(
      tousLesFabricants.map(fabricant => 
        fabricant.purge().catch(err => console.error(`Échec de purge sur le fabricant ID ${fabricant.id}:`, err))
      )
    );

    alert(`Opération réussie. Les ${tousLesFabricants.length} fabricants ont été définitivement supprimés.`);
  } catch (error) {
    alert("Une erreur générale est survenue lors du nettoyage. Regardez les logs de la console.");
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
  background-color: #fff5f5; /* Teinte rouge pour marquer la zone de danger */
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