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
    const response = await api.get(`/Assistance/Ticket/${ticketId}/Cost`);

    // console.log(`Réponse brute de /Assistance/Ticket/${ticketId}/Cost :`, response.data);
    
    // Si l'API retourne un tableau de coûts
    if (Array.isArray(response.data)) {
      return response.data.map(costData => new Cost(costData));
    }
    // Si l'API retourne un objet unique
    if (response && response.id) {
      return [new Cost(response)];
    }
    return [];
  }
}