import { apirest } from '../../apirest.js';
import api from '../../api.js';
import Item_Ticket from './Item_Ticket.js';
import { CostSqlite } from '@/models/Sqlite/CostSqlite.js';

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
   * Récupère tous les tickets (API v2).
   * @param {boolean} loadItems - Si true, charge les matériels associés en arrière-plan (⚠️ lourd si beaucoup de tickets)
   */
  static async getAll(loadItems = false) {
    try {
      const response = await api.get('/Assistance/Ticket');
      const ticketsBruts = Array.isArray(response) ? response : (response.data || []);

      // Transformation directe en instances de Ticket sans forcer l'appel API Item_Ticket par défaut
      const tickets = ticketsBruts.map(ticketData => new Ticket(ticketData));

      // Uniquement si explicitement demandé (ex: sur une vue détails ou un tableau restreint)
      if (loadItems && tickets.length > 0) {
        await Promise.all(
          tickets.map(async (ticket) => {
            try {
              ticket.items = await Item_Ticket.getByTicketId(ticket.id);
            } catch (err) {
              console.error(`Impossible de charger les items du ticket ${ticket.id}:`, err);
              ticket.items = [];
            }
          })
        );
      }

      return tickets;
    } catch (error) {
      console.error("Erreur dans Ticket.getAll :", error);
      throw error;
      return [];
    }
  }

  /**
   * Recherche un ticket par son titre (name)
   * @param {string} name - Titre du ticket
   * @returns {Ticket|null}
   */
  static async findByName(name) {
    if (!name || !name.trim()) return null;
    const normalizedName = name.trim().toLowerCase();
    try {
      const tickets = await Ticket.getAll(false);
      return tickets.find(t => t.name && t.name.toLowerCase() === normalizedName) || null;
    } catch (error) {
      console.error(`Erreur lors de la recherche du ticket "${name}" :`, error);
      return null;
    }
  }

  /**
   * Récupère un ticket par son ID et injecte ses éléments associés
   * @param {number} id 
   */
  static async getById(id) {
    try {
      const response = await api.get(`/Assistance/Ticket/${id}`);
      const ticket = new Ticket(response.data);

      try {
        ticket.items = await Item_Ticket.getByTicketId(ticket.id);
      } catch (err) {
        console.error(`Impossible de charger les items du ticket unique ${ticket.id}:`, err);
        ticket.items = [];
      }
      return ticket;
    } catch (error) {
      console.error(`Erreur lors de la récupération du ticket ${id} :`, error);
      throw error;
    }
  }

  /**
   * Crée le ticket dans GLPI et associe les items s'il y en a.
   */
  async create() {
    // 1. Création de l'entité Ticket
    const payload = {
      input: {
        id: this.id,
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

  /**
   * Récupère le nombre total de tickets existants (sans charger les données lourdes)
   * @returns {Promise<number>}
   */
  static async getTotalCount() {
    try {
      const tickets = await Ticket.getAll(false);
      return tickets.length;
    } catch (err) {
      console.error("Erreur lors du calcul du nombre total de tickets :", err);
      return 0;
    }
  }

  /**
   * Récupère le nombre de tickets ayant un statut spécifique (sans charger les données lourdes)
   * @param {number} statusId - ID du statut (1: Nouveau, 2: En cours, ..., 6: Clos)
   * @returns {Promise<number>}
   */
  static async getCountByStatus(statusId) {
    try {
      const tickets = await Ticket.getAll(false);

      const filteredTickets = tickets.filter(ticket => {
        const currentStatus = typeof ticket.status === 'object' && ticket.status !== null
          ? ticket.status.id
          : ticket.status;

        return Number(currentStatus) === Number(statusId);
      });

      return filteredTickets.length;
    } catch (err) {
      console.error(`Erreur lors du calcul des tickets pour le statut ${statusId} :`, err);
      return 0;
    }
  }

  /**
   * Récupère le nombre de tickets ayant un type spécifique (sans charger les données lourdes)
   * @param {number} typeId - ID du type (1: Incident, 2: Demande)
   * @returns {Promise<number>}
   */
  static async getCountByType(typeId) {
    try {
      const tickets = await Ticket.getAll(false);

      const filteredTickets = tickets.filter(ticket => {
        const currentType = typeof ticket.type === 'object' && ticket.type !== null
          ? ticket.type.id
          : ticket.type;

        return Number(currentType) === Number(typeId);
      });

      return filteredTickets.length;
    } catch (err) {
      console.error(`Erreur lors du calcul des tickets pour le type ${typeId} :`, err);
      return 0;
    }
  }

  /**
   * Supprime définitivement le ticket de GLPI (Purge physique en base de données)
   * @returns {Promise<boolean>} true si la suppression définitive a réussi
   */
  async purge() {
    if (!this.id) {
      console.error("Impossible de supprimer le ticket : ID manquant.");
      return false;
    }

    try {
      // await CostSqlite.purge();
      // Injection de force_purge=1 directement dans les Query Parameters de l'URL
      // C'est la méthode imparable pour contourner la corbeille de GLPI
      const url = `/Ticket/${this.id}?force_purge=1`;

      // On utilise l'API REST native de GLPI pour la suppression
      await apirest.delete(url);

      console.log(`Ticket ID ${this.id} supprimé définitivement de la base de données.`);
      return true;
    } catch (error) {
      console.error(`Erreur lors de la purge définitive du ticket ID ${this.id} :`, error);
      throw error;
    }
  }

  /**
 * Supprime définitivement tous les tickets correspondant aux statuts sélectionnés
 * @param {Array<number>} statuses_id - Exemple: [1, 2] (1: Nouveau, 2: En cours...)
 */
  async resetAllTickets(statuses_id) {
    if (!statuses_id || statuses_id.length === 0) {
      console.warn("Aucun statut sélectionné pour la réinitialisation.");
      return;
    }

    try {
      // 1. Récupérer tous les tickets (sans charger les items associés pour optimiser la vitesse)
      const tousLesTickets = await Ticket.getAll(false);

      // 2. Filtrer les tickets selon les statuts cochés
      const ticketsASupprimer = tousLesTickets.filter(ticket => {
        const currentStatus = typeof ticket.status === 'object' && ticket.status !== null
          ? ticket.status.id
          : ticket.status;

        return statuses_id.includes(Number(currentStatus));
      });

      if (ticketsASupprimer.length === 0) {
        console.log("Aucun ticket ne correspond aux statuts sélectionnés.");
        return;
      }

      console.log(`${ticketsASupprimer.length} tickets vont être purgés définitivement...`);

      // 3. Exécution des requêtes de purge en parallèle
      await Promise.all(
        ticketsASupprimer.map(async (ticket) => {
          try {
            await ticket.purge();
          } catch (err) {
            console.error(`Échec de la purge du ticket ID ${ticket.id}`, err);
          }
        })
      );

      console.log("Purge complète des tickets terminée.");

    } catch (error) {
      console.error("Erreur lors de la réinitialisation des tickets :", error);
      throw error;
    }
  }

  /**
   * Met à jour le ticket dans GLPI et gère la réassociation des items si présents.
   * @param {Object|Ticket} ticketData - Les nouvelles données du ticket contenant obligatoirement l'id
   * @returns {Promise<Object>} La réponse de l'API GLPI
   */
  async update(ticketData) {
    if (!ticketData || !ticketData.id) {
      throw new Error("Impossible de mettre à jour le ticket : l'ID est manquant dans les données fournies.");
    }

    // 1. Mise à jour de l'instance locale avec les nouvelles valeurs si passées
    this.id = ticketData.id;
    if (ticketData.name !== undefined) this.name = ticketData.name;
    if (ticketData.content !== undefined) this.content = ticketData.content;
    if (ticketData.type !== undefined) {
      this.type = typeof ticketData.type === 'object' && ticketData.type !== null ? ticketData.type.id : ticketData.type;
    }
    if (ticketData.status !== undefined) {
      this.status = typeof ticketData.status === 'object' && ticketData.status !== null ? ticketData.status.id : ticketData.status;
      this.status_details = typeof ticketData.status === 'object' ? ticketData.status : this.status_details;
    }
    if (ticketData.priority !== undefined) {
      this.priority = typeof ticketData.priority === 'object' && ticketData.priority !== null ? ticketData.priority.id : ticketData.priority;
    }
    if (ticketData.items !== undefined) this.items = ticketData.items;

    // 2. Préparation du payload pour l'API GLPI (méthode PUT)
    const payload = {
      input: {
        id: this.id,
        name: this.name,
        content: this.content,
        type: this.type,
        status: this.status,
        priority: this.priority
      }
    };

    try {
      // Utilisation du endpoint PUT /Ticket/:id pour la modification
      const response = await apirest.put(`/Ticket/${this.id}`, payload);

      // 3. Gestion optionnelle des items si vous souhaitez réassocier de nouveaux équipements
      if (ticketData.items && ticketData.items.length > 0) {
        for (const item of this.items) {
          try {
            await Item_Ticket.create({
              itemtype: item.itemtype,
              items_id: item.items_id,
              tickets_id: this.id
            });
          } catch (itemErr) {
            console.error(`Impossible d'associer l'item au ticket lors de l'update :`, itemErr);
          }
        }
      }

      return response;
    } catch (error) {
      console.error(`Erreur lors de la mise à jour du ticket ID ${this.id} :`, error);
      throw error;
    }
  }
}