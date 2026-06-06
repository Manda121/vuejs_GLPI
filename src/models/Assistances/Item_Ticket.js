import { apirest } from '../../apirest.js';

export default class Item_Ticket {
  constructor(data = {}) {
    this.id = data.id || null;
    this.itemtype = data.itemtype || '';
    this.items_id = data.items_id || null;
    this.tickets_id = data.tickets_id || null;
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
   * On cherche les éléments dont le ticket associé n'est pas spécifié/ouvert et non supprimés.
   * @param {string} itemtype - Type de l'élément (ex: 'Computer')
   */
  static async getAvailableElementsSearch(itemtype) {
    const response = await apirest.get(`/search/${itemtype}`, {
      params: {
        'criteria[0][field]': 12,          // Champ Statut du Ticket
        'criteria[0][searchtype]': 'isnot',
        'criteria[0][value]': 1,           // Exemple : 1 pour "Nouveau" ou au choix
        'criteria[1][link]': 'AND',
        'criteria[1][field]': 19,          // is_deleted
        'criteria[1][searchtype]': 'equals',
        'criteria[1][value]': 0
      }
    });
    return response.data || response;
  }

  /**
   * Récupère la liste des matériels de ce type, avec historique des tickets
   * @param {string} itemtype - Type de l'élément (ex: 'Computer')
   */
  static async getElementsWithTickets(itemtype) {
    const response = await apirest.get(`/${itemtype}`, {
      params: {
        is_deleted: 0,
        with_tickets: true,
        is_template: 0
      }
    });
    console.log('Response getElementsWithTickets:', response);

    // GLPI peut renvoyer directement le tableau, ou un objet contenant le tableau dans .data
  const items = Array.isArray(response) ? response : (response.data || []);

  // FILTRE : On élimine strictement tout ce qui a is_template == 1
  // On utilise Number() car GLPI renvoie parfois ces flags sous forme de chaînes "1" ou d'entiers 1
  const filteredItems = items.filter(item => Number(item.is_template) !== 1);

  console.log('Éléments filtrés (sans templates):', filteredItems);
  
  return filteredItems;
    return response;
  }
}
