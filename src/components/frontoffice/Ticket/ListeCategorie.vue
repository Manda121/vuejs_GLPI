<script setup>
import { ref, onMounted } from 'vue';
import { MvtSqlite } from '@/models/Sqlite/MvtSqlite';
import ListeCategorieCost from '@/views/frontoffice/Element/ListeCategorieCost.vue';
import DetailsListeCategorie from './DetailsListeCategorie.vue';

// Contiendra notre tableau d'objets prêts pour l'affichage
const tableauCategories = ref([]);
const chargement = ref(true);

const type_details = ref(null);

/**
 * Calcule les statistiques pour chaque catégorie
 */
const chargerStatistiques = async () => {
  try {
    chargement.value = true;
    
    // 1. Récupération des chaînes de caractères de chaque catégorie
    const listeNomsCategories = await MvtSqlite.getAllCategories();
    const resultatTemporaire = [];

    // 2. Boucle classique pour traiter chaque catégorie une par une
    for (let i = 0; i < listeNomsCategories.length; i++) {
      const nomCat = listeNomsCategories[i];

      // Récupère tous les mouvements enregistrés pour cette catégorie spécifique
      const mouvementsDeLaCategorie = await MvtSqlite.getByCategorie(nomCat);
      // console.log(mouvementsDeLaCategorie);
      // Initialisation de nos compteurs à 0
      let sommeGlpi = 0;
      let sommeSupercost = 0;
      let sommeReouverture = 0;
      let sommeAnnulation = 0;

      // 3. Boucle sur les mouvements pour faire le tri par type
      for (let j = 0; j < mouvementsDeLaCategorie.length; j++) {
        const mvt = mouvementsDeLaCategorie[j];

        // console.log('total: ', mvt)
        if (mvt.type == 'glpi') {
          sommeGlpi += mvt.valeur;
        } else if (mvt.type == 'supercost') {
          sommeSupercost += mvt.valeur;
        } else if (mvt.type == 'reouverture') {
          sommeReouverture += mvt.valeur;
        } else if (mvt.type == 'annulation') {
          // console.log('sommeSupercost - annulation avant: ', sommeSupercost);
          sommeSupercost += mvt.valeur;
          // console.log('sommeSupercost - annulation apres: ', sommeSupercost);
          sommeAnnulation += mvt.valeur;
        }
      }

      // Le total général prend en compte tous les coûts (y compris les annulations négatives)
      const totalGeneral = sommeGlpi + sommeSupercost + sommeReouverture;


      // On pousse un objet complet structuré pour cette ligne du tableau
      resultatTemporaire.push({
        nom: nomCat,
        glpi: sommeGlpi,
        supercost: sommeSupercost,
        reouverture: sommeReouverture,
        total: totalGeneral
      });
      // console.log('res: ', resultatTemporaire);
    }

    // Mise à jour de la variable réactive pour l'affichage
    tableauCategories.value = resultatTemporaire;

  } catch (err) {
    console.error("Erreur lors de la récupération des statistiques par catégorie:", err);
  } finally {
    chargement.value = false;
  }
};

// Exécution de la fonction au montage du composant
onMounted(() => {
  chargerStatistiques();
});
</script>

<template>
  <div class="dashboard-container">
    <h2>📊 Récapitulatif Financier par Catégorie</h2>

    <DetailsListeCategorie v-if="type_details" v-model="type_details"/>

    <div v-if="chargement" class="loading">
      Chargement du récapitulatif en cours...
    </div>

    <table v-else class="table-couts">
      <thead>
        <tr>
          <th>Catégorie</th>
          <th>Somme GLPI</th>
          <th>Somme Supercost</th>
          <th>Somme Réouverture</th>
          <th>Total Général</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="tableauCategories.length === 0">
          <td colspan="5" class="text-center">Aucun mouvement enregistré.</td>
        </tr>

        <tr v-for="(item, index) in tableauCategories" :key="index">
          <td class="font-bold" @click="type_details = item.nom">{{ item.nom }}</td>
          <td class="text-right" @click="type_details = item.nom">{{ item.glpi.toFixed(2) }}</td>
          <td class="text-right" @click="type_details = item.nom">{{ item.supercost.toFixed(2) }}</td>
          <td class="text-right" @click="type_details = item.nom">{{ item.reouverture.toFixed(2) }}</td>
          <td class="text-right total-cell" @click="type_details = item.nom">{{ item.total.toFixed(2) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>