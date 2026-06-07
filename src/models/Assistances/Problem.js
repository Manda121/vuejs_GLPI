import { apirest } from '../../apirest.js';
import api from '../../api.js';

export default class Problem {
  constructor(data = {}) {
    // Attributs principaux de base
    this.id = data.id || null;
    this.name = data.name || '';         // Titre du problème
    this.content = data.content || '';   // Description

    // Normalisation du Statut (gère l'ID brut ou l'objet { id, name })
    this.status = typeof data.status === 'object' && data.status !== null 
      ? data.status.id 
      : (data.status || 1);

    // Normalisation de la Priorité
    this.priority = typeof data.priority === 'object' && data.priority !== null 
      ? data.priority.id 
      : (data.priority || 3);
    
    // Attributs temporels issus de l'API GLPI
    this.date_creation = data.date_creation || null;
    this.date_mod = data.date_mod || null;
    this.date_solve = data.date_solve || null;
    this.date_close = data.date_close || null;
    this.urgency = data.urgency || 3;
    this.impact = data.impact || 3;
    
    this.status_details = typeof data.status === 'object' ? data.status : null;
    this.entity = data.entity || null;
  }

  /**
   * Récupère tous les problèmes.
   */
  static async getAll() {
    try {
      // Route pour l'API (généralement /Assistance/Problem ou similaire selon votre structure d'API)
      const response = await api.get('/Assistance/Problem');
      const problemesBruts = Array.isArray(response) ? response : (response.data || []);

      // Transformation en instances de Problem
      return problemesBruts.map(probData => new Problem(probData));
    } catch (error) {
      console.error("Erreur dans Problem.getAll :", error);
      return [];
    }
  }

  /**
   * Supprime définitivement le problème de GLPI (Purge physique en BDD)
   * @returns {Promise<boolean>} true si la suppression définitive a réussi
   */
  async purge() {
    if (!this.id) {
      console.error("Impossible de supprimer le problème : ID manquant.");
      return false;
    }

    try {
      // Utilisation du paramètre de force_purge directement dans l'URL REST native
      const url = `/Problem/${this.id}?force_purge=1`;

      // Appel de l'API REST native
      await apirest.delete(url);

      console.log(`Problème ID ${this.id} supprimé définitivement de la base de données.`);
      return true;
    } catch (error) {
      console.error(`Erreur lors de la purge définitive du problème ID ${this.id} :`, error);
      throw error;
    }
  }
}