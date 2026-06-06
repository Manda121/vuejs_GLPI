import { apirest } from '../../apirest.js';
import api from '../../api.js';
import Item_Ticket from './Item_Ticket.js';

export default class Ticket {
  constructor(data = {}) {
    // Attributs principaux de base
    this.id = data.id || null;
    this.name = data.name || '';         // Titre du ticket
    this.content = data.content || '';   // Description

    // Normalisation du Type (gère l'ID brut ou l'objet imbriqué)
    this.type = typeof data.type === 'object' && data.type !== null 
      ? data.type.id 
      : (data.type || 1);

    // Normalisation du Statut (gère l'ID brut ou l'objet { id, name })
    this.status = typeof data.status === 'object' && data.status !== null 
      ? data.status.id 
      : (data.status || 1);

    // Normalisation de la Priorité (gère l'ID brut ou l'objet si présent)
    this.priority = typeof data.priority === 'object' && data.priority !== null 
      ? data.priority.id 
      : (data.priority || 3);
    
    // Ajout des attributs complets issus du GET de l'API v2
    this.date_creation = data.date_creation || null;
    this.date_mod = data.date_mod || null;
    this.date_solve = data.date_solve || null;
    this.date_close = data.date_close || null;
    this.urgency = data.urgency || 3;
    this.impact = data.impact || 3;
    
    // Objets complets pour l'affichage si disponibles
    this.status_details = typeof data.status === 'object' ? data.status : null;
    this.entity = data.entity || null;
    this.location = data.location || null;
    this.request_type = data.request_type || null;
    this.user_recipient = data.user_recipient || null;
    
    // items: tableau d'objets { itemtype, items_id, ... }
    this.items = data.items || [];
  }

  /**
   * Récupère tous les tickets (API v2) et injecte leurs éléments associés (API v1)
   */
  static async getAll() {
    const response = await api.get('/Assistance/Ticket');
    // console.log("Réponse brute de /Ticket :", response);

    const ticketsBruts = Array.isArray(response) ? response : (response.data || []);

    // Pour chaque ticket, on l'instancie et on va chercher ses matériels associés en parallèle
    const ticketsComplets = await Promise.all(
      ticketsBruts.map(async (ticketData) => {
        const ticket = new Ticket(ticketData);
        try {
          // Utilisation de apirest (v1) comme demandé pour Item_Ticket
          ticket.items = await Item_Ticket.getByTicketId(ticket.id);
        } catch (err) {
          console.error(`Impossible de charger les items du ticket ${ticket.id}:`, err);
          ticket.items = [];
        }
        return ticket;
      })
    );

    return ticketsComplets;
  }

  /**
   * Récupère un ticket par son ID et injecte ses éléments associés
   * @param {number} id 
   */
  static async getById(id) {
    // Note: Utilisation de api ou apirest selon vos routes de détails, ajusté ici sur apirest selon votre fichier initial
    const response = await api.get(`/Assistance/Ticket/${id}`);
    const ticket = new Ticket(response.data);
    
    try {
        ticket.items = await Item_Ticket.getByTicketId(ticket.id);
    } catch (err) {
        console.error(`Impossible de charger les items du ticket unique ${ticket.id}:`, err);
        ticket.items = [];
    }
    // console.log(`Réponse brute de /Ticket/${id} :`, response);

    return ticket;
  }

  /**
   * Crée le ticket dans GLPI et associe les items s'il y en a.
   * Le principe et le payload restent strictement identiques à votre code initial.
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