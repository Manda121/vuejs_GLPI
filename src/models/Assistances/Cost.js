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
    this.tickets_id = data.tickets_id || null;   // Champ retourné par l'API REST v1
    this.budget = data.budget || null;
    this.entity = data.entity || null;
    this.nativeTotalCost = data.totalcost || null;
  }

  /**
   * Retourne l'ID du ticket associé, quel que soit le format source (v1 ou v2)
   * @returns {number|null}
   */
  get ticketId() {
    if (this.tickets_id) return Number(this.tickets_id);
    if (typeof this.ticket === 'object' && this.ticket !== null) return Number(this.ticket.id);
    if (this.ticket) return Number(this.ticket);
    return null;
  }

  /**
   * Getter pour obtenir le coût total calculé ou natif
   * @returns {number}
   */
  get totalCost() {
    if (this.nativeTotalCost !== null && this.nativeTotalCost !== undefined) {
      return parseFloat(this.nativeTotalCost) || 0;
    }

    // Formule de secours : (Coût Horaire * Durée en heures) + Coût Fixe + Coût Matériel
    const hourly = parseFloat(this.cost_time) || 0;
    const durationInHours = (parseInt(this.duration) || 0) / 3600;
    const fixed = parseFloat(this.cost_fixed) || 0;
    const material = parseFloat(this.cost_material) || 0;

    return (hourly * durationInHours) + fixed + material;
  }

  /**
   * Récupère TOUS les coûts de l'application (Via l'API REST native de GLPI)
   */
  static async getAll() {
    try {
      // On interroge l'endpoint global de GLPI pour récupérer la liste complète des coûts
      // On demande un grand nombre de résultats (ex: range=0-9999) pour être sûr de tout avoir
      const response = await apirest.get('/TicketCost?range=0-9999');
      const costBruts = Array.isArray(response) ? response : (response.data || []);

      return costBruts.map(costData => new Cost(costData));
    } catch (error) {
      console.error("Erreur lors de la récupération de la totalité des coûts :", error);
      return [];
    }
  }

  /**
   * Récupère tous les coûts associés à un ticket spécifique (Via la sous-ressource GLPI)
   * @param {number} id_ticket - L'identifiant du ticket
   * @returns {Promise<Cost[]>}
   */
  static async getByTicketId(id_ticket) {
    try {
      // Interroge l'endpoint de sous-ressource de GLPI : /Ticket/{id}/TicketCost
      const response = await api.get(`/Assistance/Ticket/${id_ticket}/Cost`);
      const costBruts = Array.isArray(response) ? response : (response.data || []);

      return costBruts.map(costData => new Cost(costData));
    } catch (error) {
      console.error(`Erreur lors de la récupération des coûts pour le ticket ID ${id_ticket} :`, error);
      return [];
    }
  }

  /**
   * Crée un coût de ticket dans GLPI
   * @param {Object} data - { tickets_id, actiontime, cost_time, cost_fixed }
   * @returns {Cost}
   */
  static async create(data) {
    try {
      const payload = {
        input: {
          tickets_id: data.tickets_id,
          actiontime: data.actiontime || 0,
          cost_time: data.cost_time || 0,
          cost_fixed: data.cost_fixed || 0,
          name: data.name || 'Import CSV'
        }
      };
      const response = await apirest.post('/TicketCost', payload);
      return new Cost(response);
    } catch (error) {
      console.error("Erreur lors de la création du coût :", error);
      throw error;
    }
  }

  /**
   * Construit une Map<ticketId, totalCostGlpi> à partir de tous les coûts GLPI.
   * Chaque entrée = somme de tous les TicketCost pour ce ticket.
   * @returns {Promise<Map<number, number>>}
   */
  static async getCostMapByTicket() {
    const costs = await Cost.getAll();
    const map = new Map();
    for (const c of costs) {
      const tid = c.ticketId;
      if (tid == null) continue;
      map.set(tid, (map.get(tid) ?? 0) + c.totalCost);
    }
    return map;
  }

  /**
   * Supprime définitivement le coût de GLPI (Purge physique en BDD)
   */
  async purge() {
    if (!this.id) return false;
    try {
      const url = `/TicketCost/${this.id}?force_purge=1`;
      await apirest.delete(url);
      console.log(`Coût ID ${this.id} purgé définitivement.`);
      return true;
    } catch (error) {
      console.error(`Erreur lors de la purge du coût ID ${this.id} :`, error);
      throw error;
    }
  }
}