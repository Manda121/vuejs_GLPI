import api from '../../api.js';
import { apirest } from '../../apirest.js';

export default class State {
    constructor(data = {}) {
        this.id = data.id || null;
        this.name = data.name || '';
        this.completename = data.completename || '';
        this.comment = data.comment || '';
    }

    /**
     * Récupère TOUS les statuts enregistrés (API v2)
     */
    static async getAll() {
        try {
            const response = await api.get('/Dropdowns/State');
            const rawData = Array.isArray(response) ? response : (response.data || []);
            return rawData.map(data => new State(data));
        } catch (error) {
            console.error("Erreur lors de la récupération des statuts :", error);
            return [];
        }
    }

    /**
     * Recherche un statut par nom
     * @param {string} name - Nom à rechercher
     * @returns {State|null}
     */
    static async findByName(name) {
        if (!name || !name.trim()) return null;
        const normalizedName = name.trim().toLowerCase();

        try {
            const states = await State.getAll();
            return states.find(s =>
                (s.name && s.name.toLowerCase() === normalizedName) ||
                (s.completename && s.completename.toLowerCase() === normalizedName)
            ) || null;
        } catch (error) {
            console.error(`Erreur lors de la recherche du statut "${name}" :`, error);
            return null;
        }
    }

    /**
     * Recherche un statut par nom ; le crée s'il n'existe pas
     * @param {string} name - Nom du statut
     * @returns {State}
     */
    static async findOrCreate(name) {
        if (!name || !name.trim()) return null;

        const existing = await State.findByName(name);
        if (existing) return existing;

        try {
            const payload = {
                input: {
                    name: name.trim(),
                    completename: name.trim()
                }
            };

            const response = await apirest.post('/State', payload);
            return new State({ id: response.id, name: name.trim(), completename: name.trim() });
        } catch (error) {
            console.error(`Erreur lors de la création du statut "${name}" :`, error);
            throw error;
        }
    }
}
