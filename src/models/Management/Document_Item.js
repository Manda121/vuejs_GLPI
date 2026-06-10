// src/models/Management/Document_Item.js
import { apirest } from '@/apirest';

export default class Document_Item {
  constructor(data = {}) {
    this.id = data.id || null;
    this.documents_id = data.documents_id || null;
    this.items_id = data.items_id || null;
    this.itemtype = data.itemtype || null;
    this.entities_id = data.entities_id || 0;
    this.is_recursive = data.is_recursive || 0;
    this.date_mod = data.date_mod || null;
    this.date_creation = data.date_creation || null;
    this.users_id = data.users_id || null;
    this.timeline_position = data.timeline_position || 0;
  }

  /**
   * Associe un document GLPI à un élément (Computer, Monitor, etc.)
   * @param {number} documents_id - ID du document uploadé
   * @param {number} items_id     - ID de l'élément cible (ex: ID du Computer)
   * @param {string} itemtype     - Type de l'élément cible (ex: 'Computer', 'Monitor')
   * @returns {Promise<Document_Item>}
   */
  static async create(documents_id, items_id, itemtype) {
    if (!documents_id || !items_id || !itemtype) {
      throw new Error('documents_id, items_id et itemtype sont requis pour créer un Document_Item.');
    }

    const payload = {
      input: {
        documents_id,
        items_id,
        itemtype,
      }
    };

    try {
      const response = await apirest.post('/Document_Item', payload);
      return new Document_Item(response);
    } catch (error) {
      console.error(
        `Erreur lors de l'association du document ${documents_id} à l'élément ${itemtype} #${items_id} :`,
        error
      );
      throw error;
    }
  }

  /**
   * Récupère toutes les associations d'un document donné
   * @param {number} documents_id
   * @returns {Promise<Document_Item[]>}
   */
  static async getByDocumentId(documents_id) {
    try {
      const response = await apirest.get(`/Document/${documents_id}/Document_Item`);
      const raw = Array.isArray(response) ? response : [];
      return raw.map(d => new Document_Item(d));
    } catch (error) {
      console.error(`Erreur lors de la récupération des associations pour le document ${documents_id} :`, error);
      return [];
    }
  }

  /**
   * Récupère toutes les associations pour un élément donné
   * @param {number} items_id
   * @param {string} itemtype
   * @returns {Promise<Document_Item[]>}
   */
  static async getByItem(items_id, itemtype) {
    try {
      const response = await apirest.get(`/${itemtype}/${items_id}/Document_Item`);
      const raw = Array.isArray(response) ? response : [];
      return raw.map(d => new Document_Item(d));
    } catch (error) {
      console.error(`Erreur lors de la récupération des associations pour ${itemtype} #${items_id} :`, error);
      return [];
    }
  }

  /**
   * Récupère la totalité des liaisons Document_Item via l'API REST.
   * @returns {Promise<Document_Item[]>}
   */
  static async getAll() {
    try {
      const response = await apirest.get('/Document_Item');
      const raw = Array.isArray(response) ? response : (response.data || []);
      return raw.map(d => new Document_Item(d));
    } catch (error) {
      console.error('Erreur lors de la récupération de toutes les liaisons (Document_Item.getAll) :', error);
      return [];
    }
  }

  /**
   * Supprime une liaison Document_Item spécifique par son ID.
   * @param {number} id - L'identifiant de la liaison à supprimer
   * @returns {Promise<boolean>}
   */
  static async delete(id) {
    try {
      await apirest.delete(`/Document_Item/${id}`);
      return true;
    } catch (error) {
      console.error(`Erreur lors de la suppression de la liaison Document_Item ID ${id} :`, error);
      throw error;
    }
  }

  /**
   * Réinitialise (efface) toutes les liaisons Document_Item une par une.
   * @param {Function} [onProgress] - Callback optionnel pour suivre la progression du traitement
   */
  static async resetAll(onProgress = null) {
    const items = await this.getAll();
    let current = 0;
    for (const item of items) {
      try {
        await this.delete(item.id);
      } catch (err) {
        console.error(`Échec de la suppression de la liaison ${item.id}`);
      }
      current++;
      if (onProgress) onProgress(current, items.length);
    }
    return items.length;
  }
}