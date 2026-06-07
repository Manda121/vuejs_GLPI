import api from '../../api.js';
import { apirest } from '../../apirest.js';

export default class User {
  constructor(data = {}) {
    this.id = data.id || null;
    this.name = data.name || '';
    this.username = data.username || '';
    this.realname = data.realname || '';
    this.firstname = data.firstname || '';
  }

  /**
   * Récupère TOUS les utilisateurs enregistrés (API v2)
   */
  static async getAll() {
    try {
      const response = await api.get('/Administration/User');
      const rawData = Array.isArray(response) ? response : (response.data || []);
      return rawData.map(data => new User(data));
    } catch (error) {
      console.error("Erreur lors de la récupération des utilisateurs :", error);
      return [];
    }
  }

  /**
   * Recherche un utilisateur par nom (comparaison sur name, realname, firstname, ou combinaison)
   * @param {string} name - Nom à rechercher
   * @returns {User|null}
   */
  static async findByName(name) {
    if (!name || !name.trim()) return null;
    const normalizedName = name.trim().toLowerCase();

    try {
      const users = await User.getAll();
      return users.find(u => {
        const fullName = `${u.realname || ''} ${u.firstname || ''}`.trim().toLowerCase();
        return (
          (u.name && u.name.toLowerCase() === normalizedName) ||
          (u.username && u.username.toLowerCase() === normalizedName) ||
          (u.realname && u.realname.toLowerCase() === normalizedName) ||
          fullName === normalizedName
        );
      }) || null;
    } catch (error) {
      console.error(`Erreur lors de la recherche de l'utilisateur "${name}" :`, error);
      return null;
    }
  }

  /**
   * Recherche un utilisateur par nom ; le crée s'il n'existe pas
   * @param {string} name - Nom de l'utilisateur
   * @returns {User}
   */
  static async findOrCreate(name) {
    if (!name || !name.trim()) return null;

    const existing = await User.findByName(name);
    if (existing) return existing;

    try {
      // Découpage du nom en realname et firstname si possible
      const parts = name.trim().split(' ');
      const realname = parts[0] || name;
      const firstname = parts.slice(1).join(' ') || '';

      const payload = {
        input: {
          name: name.trim().toLowerCase().replace(/\s+/g, '_'),
          realname: realname,
          firstname: firstname
        }
      };

      const response = await apirest.post('/User', payload);
      return new User({ id: response.id, name: name, realname, firstname });
    } catch (error) {
      console.error(`Erreur lors de la création de l'utilisateur "${name}" :`, error);
      throw error;
    }
  }
}
