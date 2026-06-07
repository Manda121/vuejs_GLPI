import api from '../../api.js';
import { apirest } from '../../apirest.js';

export default class Manufacturer {
  constructor(data = {}) {
    this.id = data.id || null;
    this.name = data.name || '';
    this.comment = data.comment || '';
  }

  /**
   * Récupère TOUS les fabricants enregistrés (Dropdowns)
   */
  static async getAll() {
    try {
      // Appel vers votre route d'API
      const response = await api.get('/dropdowns/manufacturer');
      const fabricantsBruts = Array.isArray(response) ? response : (response.data || []);

      return fabricantsBruts.map(data => new Manufacturer(data));
    } catch (error) {
      console.error("Erreur lors de la récupération de la totalité des fabricants :", error);
      return [];
    }
  }

  /**
   * Recherche un fabricant par nom
   * @param {string} name - Nom à rechercher
   * @returns {Manufacturer|null}
   */
  static async findByName(name) {
    if (!name || !name.trim()) return null;
    const normalizedName = name.trim().toLowerCase();
    try {
      const manufacturers = await Manufacturer.getAll();
      return manufacturers.find(m => m.name && m.name.toLowerCase() === normalizedName) || null;
    } catch (error) {
      console.error(`Erreur lors de la recherche du fabricant "${name}" :`, error);
      return null;
    }
  }

  /**
   * Recherche un fabricant par nom ; le crée s'il n'existe pas
   * @param {string} name - Nom du fabricant
   * @returns {Manufacturer}
   */
  static async findOrCreate(name) {
    if (!name || !name.trim()) return null;

    const existing = await Manufacturer.findByName(name);
    if (existing) return existing;

    try {
      const payload = { input: { name: name.trim() } };
      const response = await apirest.post('/Manufacturer', payload);
      return new Manufacturer({ id: response.id, name: name.trim() });
    } catch (error) {
      console.error(`Erreur lors de la création du fabricant "${name}" :`, error);
      throw error;
    }
  }

  /**
   * Supprime définitivement le fabricant de GLPI (Purge physique en BDD)
   * @returns {Promise<boolean>} true si la suppression définitive a réussi
   */
  async purge() {
    if (!this.id) {
      console.error("Impossible de supprimer le fabricant : ID manquant.");
      return false;
    }

    try {
      // On utilise l'URL spécifiée en y ajoutant force_purge=1 pour nettoyer la BDD
      const url = `/dropdowns/manufacturer/${this.id}?force_purge=1`;

      // Appel de la méthode DELETE
      await api.delete(url);

      console.log(`Fabricant ID ${this.id} (${this.name}) purgé définitivement.`);
      return true;
    } catch (error) {
      console.error(`Erreur lors de la purge définitive du fabricant ID ${this.id} :`, error);
      throw error;
    }
  }
}