import api from '../../api.js';
import { apirest } from '../../apirest.js';

export default class Location {
    constructor(data = {}) {
        this.id = data.id || null;
        this.name = data.name || '';
        this.completename = data.completename || '';
        this.comment = data.comment || '';
    }

    /**
     * Récupère TOUTES les localisations enregistrées (API v2)
     */
    static async getAll() {
        try {
            const response = await api.get('/Dropdowns/Location');
            const rawData = Array.isArray(response) ? response : (response.data || []);
            return rawData.map(data => new Location(data));
        } catch (error) {
            console.error("Erreur lors de la récupération des localisations :", error);
            return [];
        }
    }

    /**
     * Recherche une localisation par nom
     * @param {string} name - Nom à rechercher
     * @returns {Location|null}
     */
    static async findByName(name) {
        if (!name || !name.trim()) return null;
        const normalizedName = name.trim().toLowerCase();

        try {
            const locations = await Location.getAll();
            return locations.find(l =>
                (l.name && l.name.toLowerCase() === normalizedName) ||
                (l.completename && l.completename.toLowerCase() === normalizedName)
            ) || null;
        } catch (error) {
            console.error(`Erreur lors de la recherche de la localisation "${name}" :`, error);
            return null;
        }
    }

    /**
     * Recherche une localisation par nom ; la crée si elle n'existe pas
     * @param {string} name - Nom de la localisation
     * @returns {Location}
     */
    static async findOrCreate(name) {
        if (!name || !name.trim()) return null;

        const existing = await Location.findByName(name);
        if (existing) return existing;

        try {
            const payload = {
                input: {
                    name: name.trim(),
                    completename: name.trim()
                }
            };

            const response = await apirest.post('/Location', payload);
            return new Location({ id: response.id, name: name.trim(), completename: name.trim() });
        } catch (error) {
            console.error(`Erreur lors de la création de la localisation "${name}" :`, error);
            throw error;
        }
    }
}
