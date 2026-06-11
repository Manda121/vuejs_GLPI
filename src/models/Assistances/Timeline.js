import api from '@/api.js'; // Ajustez le chemin vers votre api.js

export default class Timeline {
  constructor(data = {}) {
    this.type = data.type || ''; // "Followup", "Task", "Solution", etc.
    
    // Extraction des données imbriquées de l'item
    const item = data.item || {};
    this.id = item.id || null;
    this.content = item.content || ''; // Contenu HTML (ex: "<p>on vas s en occupper</p>")
    this.is_private = item.is_private || false;
    this.date = item.date || item.date_creation || null;
    this.timeline_position = item.timeline_position || 0;

    // Informations sur l'auteur
    this.user = item.user ? {
      id: item.user.id,
      name: item.user.name
    } : { id: null, name: 'Système' };

    // Source (Helpdesk, Mail, etc.)
    this.request_type = item.request_type ? item.request_type.name : null;
  }

  /**
   * Récupère l'ensemble de la Timeline d'un ticket spécifique (API v2)
   * @param {number|string} id_ticket - L'identifiant du ticket
   * @returns {Promise<Timeline[]>}
   */
  static async getByTicketId(id_ticket) {
    if (!id_ticket) return [];
    try {
      // Interroge l'endpoint documenté /Assistance/Ticket/:id/Timeline
      const response = await api.get(`/Assistance/Ticket/${id_ticket}/Timeline`);
      const timelineBrute = Array.isArray(response) ? response : (response.data || []);

      // On mappe les résultats et on les trie par position ou par date
      return timelineBrute
        .map(element => new Timeline(element))
        .sort((a, b) => new Date(a.date) - new Date(b.date)); // Du plus ancien au plus récent
    } catch (error) {
      console.error(`Erreur lors de la récupération de la timeline du ticket ${id_ticket}:`, error);
      return [];
    }
  }
}