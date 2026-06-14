import { apirest } from '../../apirest.js';
import api from '../../api.js';
import { CostSqlite } from '@/models/Sqlite/CostSqlite.js';
import { ReouvertureSqlite } from '@/models/Sqlite/ReouvertureSqlite.js';

export default class Cost {
  constructor(data = {}) {
    this.id = data.id || null;
    this.name = data.name || '';
    this.comment = data.comment || '';
    this.date_begin = data.date_begin || null;
    this.date_end = data.date_end || null;
    this.duration = data.actiontime || data.duration || 0; // Utiliser actiontime de GLPI
    this.cost_time = data.cost_time || 0;
    this.cost_fixed = data.cost_fixed || 0;
    this.cost_material = data.cost_material || 0;
    this.ticket = data.ticket || null;
    this.tickets_id = data.tickets_id || null;
    this.budget = data.budget || null;
    this.entity = data.entity || null;
    this.nativeTotalCost = data.totalcost || null;
  }

  /**
   * Retourne l'ID du ticket associé
   */
  get ticketId() {
    if (this.tickets_id) return Number(this.tickets_id);
    if (typeof this.ticket === 'object' && this.ticket !== null) return Number(this.ticket.id);
    if (this.ticket) return Number(this.ticket);
    return null;
  }

  /**
   * Calcul obligatoire basé sur le coût horaire et la durée
   */
  get totalCost() {
    // Règle demandée : Utiliser le coût horaire * durée en heures
    const hourly = parseFloat(this.cost_time) || 0;
    const durationInHours = (parseInt(this.duration) || 0) / 3600; // Passage des secondes en heures
    const fixed = parseFloat(this.cost_fixed) || 0;
    const material = parseFloat(this.cost_material) || 0;

    return (hourly * durationInHours) + fixed + material;
  }

  static async totalCostWithSqlite(ticketId) {
    const total = this.totalCost;

    console.log('total dans totalCostWithSqlite : ', total);

    const costSqlite = await CostSqlite.getSumByTicketId(ticketId);
    console.log('costSqlite dans totalCostWithSqlite : ', costSqlite);
    const reouvertureSqlite = await ReouvertureSqlite.getSumByTicketId(ticketId);
    console.log('reouvertureSqlite dans totalCostWithSqlite : ', reouvertureSqlite);

    return total + costSqlite + reouvertureSqlite;
  }

  /**
   * Récupère TOUS les coûts de GLPI
   */
  static async getAll() {
    try {
      const response = await apirest.get('/TicketCost?range=0-9999');
      const costBruts = Array.isArray(response) ? response : (response.data || []);

      const listeCouts = [];
      for (let i = 0; i < costBruts.length; i++) {
        listeCouts.push(new Cost(costBruts[i]));
      }
      return listeCouts;
    } catch (error) {
      console.error("Erreur lors de la récupération de la totalité des coûts :", error);
      return [];
    }
  }

  /**
   * Récupère tous les coûts d'un ticket spécifique
   */
  static async getByTicketId(id_ticket) {
    try {
      const response = await api.get(`/Assistance/Ticket/${id_ticket}/Cost`);
      const costBruts = Array.isArray(response) ? response : (response.data || []);

      const listeCouts = [];
      for (let i = 0; i < costBruts.length; i++) {
        listeCouts.push(new Cost(costBruts[i]));
      }
      return listeCouts;
    } catch (error) {
      console.error(`Erreur lors de la récupération des coûts pour le ticket ID ${id_ticket} :`, error);
      return [];
    }
  }

  /**
   * Crée un coût de ticket dans GLPI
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
   * Supprime le coût de GLPI
   */
  async purge() {
    if (!this.id) return false;
    try {
      // await CostSqlite.purge();
      const url = `/TicketCost/${this.id}?force_purge=1`;
      await apirest.delete(url);
      return true;
    } catch (error) {
      console.error(`Erreur lors de la purge du coût ID ${this.id} :`, error);
      throw error;
    }
  }
}