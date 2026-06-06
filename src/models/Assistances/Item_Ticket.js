import { apirest } from '../../apirest.js';

export default class Item_Ticket {
  constructor(data = {}) {
    this.id = data.id || null;
    this.itemtype = data.itemtype || '';
    this.items_id = data.items_id || null;
    this.tickets_id = data.tickets_id || null;
  }

  /**
   * Récupère les liaisons d'équipements pour un Ticket donné (API v1)
   * @param {number} ticketId 
   */
  static async getByTicketId(ticketId) {
    const response = await apirest.get(`/Ticket/${ticketId}/Item_Ticket`);
    const data = Array.isArray(response) ? response : (response.data || []);
    return data.map(itemData => new Item_Ticket(itemData));
  }

  /**
   * Créer un lien entre un ticket et un élément (ex: Computer)
   * @param {Object} data - { itemtype, items_id, tickets_id }
   */
  static async create(data) {
    const payload = {
      input: {
        itemtype: data.itemtype,
        items_id: data.items_id,
        tickets_id: data.tickets_id
      }
    };
    const response = await apirest.post('/Item_Ticket', payload);
    return new Item_Ticket(response);
  }

  /**
   * Récupère tous les types de matériels (ordinateur, moniteur, etc.) possibles
   */
  static async getMaterialTypes() {
    const response = await apirest.get('/listSearchOptions/Item_Ticket');
    return response['5']?.choices || {};
  }

  /**
   * Recherche avancée des éléments disponibles pour l'ajout
   */
  static async getAvailableElementsSearch(itemtype) {
    const response = await apirest.get(`/search/${itemtype}`, {
      params: {
        'criteria[0][field]': 12,
        'criteria[0][searchtype]': 'isnot',
        'criteria[0][value]': 1,
        'criteria[1][link]': 'AND',
        'criteria[1][field]': 19,
        'criteria[1][searchtype]': 'equals',
        'criteria[1][value]': 0
      }
    });
    return response.data || response;
  }

  /**
   * Récupère la liste des matériels de ce type, avec historique des tickets
   */
  static async getElementsWithTickets(itemtype) {
    const response = await apirest.get(`/${itemtype}`, {
      params: {
        is_deleted: 0,
        with_tickets: true,
        is_template: 0
      }
    });

    console.log(`Réponse brute de /${itemtype} avec tickets :`, response);

    const items = Array.isArray(response) ? response : (response.data || []);
    const filteredItems = items.filter(item => Number(item.is_template) !== 1);
    
    return filteredItems;
  }
}