import { apirest } from '../../apirest.js';
import api from '../../api.js';

export default class Model {
  constructor(data = {}, itemtype = 'Computer') {
    this.id = data.id || null;
    this.name = data.name || '';
    this.comment = data.comment || '';
    this.product_number = data.product_number || '';

    // On garde en mémoire le type d'élément associé (ex: 'Computer', 'Monitor')
    // pour pouvoir faire la purge sur la bonne table de dropdown
    this._itemtype = itemtype;
  }

  /**
   * Récupère TOUS les modèles pour un type d'élément spécifique
   * @param {string} itemtype - Exemple: 'Computer', 'Monitor', 'Peripheral'
   */
  static async getAllByType(itemtype = 'Computer') {
    try {
      // Construction dynamique de la route Dropdown de GLPI
      const url = `/Dropdowns/${itemtype}Model?range=0-9999`;

      const response = await api.get(url);
      const modelesBruts = Array.isArray(response) ? response : (response.data || []);

      // On passe l'itemtype au constructeur pour chaque modèle instancié
      return modelesBruts.map(modelData => new Model(modelData, itemtype));
    } catch (error) {
      console.error(`Erreur lors de la récupération des modèles pour ${itemtype} :`, error);
      return [];
    }
  }

  /**
   * Recherche un modèle par nom pour un type d'élément donné
   * @param {string} name - Nom du modèle
   * @param {string} itemtype - Type d'élément (ex: 'Computer', 'Monitor')
   * @returns {Model|null}
   */
  static async findByName(name, itemtype = 'Computer') {
    if (!name || !name.trim()) return null;
    const normalizedName = name.trim().toLowerCase();
    try {
      const models = await Model.getAllByType(itemtype);
      return models.find(m => m.name && m.name.toLowerCase() === normalizedName) || null;
    } catch (error) {
      console.error(`Erreur lors de la recherche du modèle "${name}" (${itemtype}) :`, error);
      return null;
    }
  }

  /**
   * Recherche un modèle par nom ; le crée s'il n'existe pas
   * @param {string} name - Nom du modèle
   * @param {string} itemtype - Type d'élément (ex: 'Computer', 'Monitor')
   * @returns {Model}
   */
  static async findOrCreate(name, itemtype = 'Computer') {
    if (!name || !name.trim()) return null;

    const existing = await Model.findByName(name, itemtype);
    if (existing) return existing;

    try {
      const payload = { input: { name: name.trim() } };
      const response = await apirest.post(`/${itemtype}Model`, payload);
      return new Model({ id: response.id, name: name.trim() }, itemtype);
    } catch (error) {
      console.error(`Erreur lors de la création du modèle "${name}" (${itemtype}) :`, error);
      throw error;
    }
  }

  /**
   * Supprime définitivement le modèle de la base de données GLPI (Purge physique)
   * @returns {Promise<boolean>} true si la suppression définitive a réussi
   */
  async purge() {
    if (!this.id || !this._itemtype) {
      console.error("Impossible de supprimer le modèle : ID ou type d'élément manquant.");
      return false;
    }

    try {
      // URL de l'API REST native avec force_purge=1 pour contourner la corbeille
      const url = `/Dropdowns/${this._itemtype}Model/${this.id}?force_purge=1`;

      // Appel à l'API REST native
      await api.delete(url);

      console.log(`Modèle ID ${this.id} de type ${this._itemtype}Model purgé définitivement.`);
      return true;
    } catch (error) {
      console.error(`Erreur lors de la purge du modèle ID ${this.id} (${this._itemtype}Model) :`, error);
      throw error;
    }
  }
}