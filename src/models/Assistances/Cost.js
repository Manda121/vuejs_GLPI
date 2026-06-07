import { apirest } from '../../apirest.js';
import api from '../../api.js';

export default class Cost {
  constructor(data = {}) {
    this.id = data.id || null;
    this.name = data.name || '';
    this.comment = data.comment || '';
    this.date_begin = data.date_begin || null;
    this.date_end = data.date_end || null;
    this.duration = data.duration || 0;
    this.cost_time = data.cost_time || 0;
    this.cost_fixed = data.cost_fixed || 0;
    this.cost_material = data.cost_material || 0;
    this.ticket = data.ticket || null;
    this.budget = data.budget || null;
    this.entity = data.entity || null;
  }

  /**
   * Récupère les coûts d'un ticket spécifique (API v2)
   * @param {number} ticketId 
   */
  static async getByTicketId(ticketId) {
    try {
      const response = await api.get(`/Assistance/Ticket/${ticketId}/Cost`);
      
      if (Array.isArray(response.data)) {
        return response.data.map(costData => new Cost(costData));
      }
      if (response && response.id) {
        return [new Cost(response)];
      }
      return [];
    } catch (error) {
      console.error(`Erreur lors de la récupération des coûts du ticket ${ticketId} :`, error);
      return [];
    }
  }

  /**
   * Supprime définitivement le coût de GLPI (Purge physique en BDD)
   * @returns {Promise<boolean>} true si la suppression définitive a réussi
   */
  async purge() {
    if (!this.id) {
      console.error("Impossible de supprimer le coût : ID manquant.");
      return false;
    }

    try {
      // Dans GLPI, l'objet standard pour les coûts de ticket est TicketCost
      const url = `/TicketCost/${this.id}?force_purge=1`;

      // Appel de l'API REST native pour nettoyer la BDD
      await apirest.delete(url);

      console.log(`Coût ID ${this.id} purgé définitivement de la base de données.`);
      return true;
    } catch (error) {
      console.error(`Erreur lors de la purge définitive du coût ID ${this.id} :`, error);
      throw error;
    }
  }
}