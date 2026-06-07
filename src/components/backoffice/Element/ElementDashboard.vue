<template>
  <div>
    <h2>Tableau de bord des Actifs GLPI</h2>

    <div>
      <div>
        <p>Total Global (Hors Templates)</p>
        <p v-if="loading">Chargement...</p>
        <p v-else>{{ totalCount }}</p>
      </div>
    </div>

    <hr />

    <h3>Détails par types d'actifs</h3>
    
    <div v-if="loading">Chargement des catégories...</div>
    
    <div v-else>
      <div v-for="asset in assetTypes" :key="asset.type">
        <div v-if="asset.count > 0">
          <p><strong>{{ asset.label }}</strong></p>
          <p>Quantité : {{ asset.count }}</p>
        </div>
      </div>
    </div>

    <div v-if="error">
      {{ error }}
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { Global } from '@/models/Assets/Global.js'; //

// États réactifs
const totalCount = ref(0);
const loading = ref(true);
const error = ref(null);

// Liste exhaustive des itemtypes principaux d'inventaire GLPI
const assetTypes = ref([
  { type: 'Computer', label: 'Ordinateurs', count: 0 }, //
  { type: 'Monitor', label: 'Écrans', count: 0 }, //
  { type: 'Software', label: 'Logiciels', count: 0 }, //
  { type: 'NetworkEquipment', label: 'Matériels Réseau', count: 0 },
  { type: 'Printer', label: 'Imprimantes', count: 0 }, //
  { type: 'Cartridge', label: 'Cartouches', count: 0 },
  { type: 'Consumable', label: 'Consommables', count: 0 },
  { type: 'Peripheral', label: 'Périphériques', count: 0 }, //
  { type: 'Phone', label: 'Téléphones', count: 0 },
  { type: 'Enclosure', label: 'Baies / Armoires', count: 0 }, //
  { type: 'PDU', label: 'PDU / Prises commandées', count: 0 }, //
  { type: 'PassiveDevice', label: 'Équipements Passifs', count: 0 }, //
  { type: 'Unmanaged', label: 'Matériels Non Gérés', count: 0 }, //
  { type: 'Cable', label: 'Câbles', count: 0 }, //
  { type: 'Simcard', label: 'Cartes SIM', count: 0 }, //
  { type: 'Rack', label: 'Châssis / Racks', count: 0 }
]);

onMounted(async () => {
  try {

    const elements = await Global.getAll(true);
    loading.value = true;

    // 1. Récupération du total général
    totalCount.value = await Global.getTotalCount(elements);

    // 2. Construction dynamique des requêtes pour chaque type d'actif GLPI
    const promises = assetTypes.value.map(asset => Global.getCountByType(elements, asset.type));

    // 3. Exécution en parallèle de tous les getCountByType(type)
    const results = await Promise.all(promises);

    // 4. Assignation des résultats dans notre tableau réactif
    results.forEach((count, index) => {
      assetTypes.value[index].count = count;
    });

  } catch (err) {
    console.error("Erreur lors de la récupération du parc GLPI :", err);
    error.value = "Impossible de charger les statistiques d'inventaire.";
  } finally {
    loading.value = false;
  }
});
</script>