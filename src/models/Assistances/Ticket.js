import { apirest } from '../../apirest.js';
import api from '../../api.js';
import Item_Ticket from './Item_Ticket.js';

export default class Ticket {
  constructor(data = {}) {
    this.id = data.id || null;
    this.type = data.type || 1; 
    this.name = data.name || '';         // Titre du ticket
    this.content = data.content || '';   // Description
    this.status = data.status || 1;      // Statut
    this.priority = data.priority || 3;  // Priorité
    
    // items: tableau d'objets { itemtype, items_id }
    this.items = data.items || [];
  }

  /**
   * Récupère tous les tickets
   */
  static async getAll() {
    const response = await api.get('/Assistance/Ticket');
    console.log("Réponse brute de /Ticket :", response);
    // return response.map(ticketData => new Ticket(ticketData));
    return response;
  }

  /**
   * Récupère un ticket par son ID
   * @param {number} id 
   */
  static async getById(id) {
    const response = await apirest.get(`/Assistance/Ticket/${id}`);
    return new Ticket(response);
  }

  /**
   * Crée le ticket dans GLPI et associe les items s'il y en a.
   */
  async create() {
    // 1. Création de l'entité Ticket
    const payload = {
      input: {
        type: this.type,
        name: this.name,
        content: this.content,
        status: this.status,
        priority: this.priority
      }
    };
    
    const ticketResponse = await apirest.post('/Ticket', payload);
    this.id = ticketResponse.id;

    // 2. Création des liens avec Item_Ticket si des éléments sont associés
    if (this.items && this.items.length > 0) {
      for (const item of this.items) {
        await Item_Ticket.create({
          itemtype: item.itemtype,
          items_id: item.items_id,
          tickets_id: this.id
        });
      }
    }

    return ticketResponse;
  }
}
