// src/models/Global.js
import api from '@/api';

export class Global {
    constructor(data = {}) {
        this._itemtype = data._itemtype || 'Computer';
        this.id = data.id || null;
        this.name = data.name || '';
        this.comment = data.comment || '';
        this.is_recursive = !!data.is_recursive;
        this.contact = data.contact || '';
        this.contact_num = data.contact_num || '';
        this.serial = data.serial || '';
        this.otherserial = data.otherserial || '';
        this.is_deleted = !!data.is_deleted;
        this.date_creation = data.date_creation || null;
        this.date_mod = data.date_mod || null;

        // Propriétés chargées à la demande via l'API spécifique
        this.is_template = data.is_template !== undefined ? !!data.is_template : null;
        this.template_name = data.template_name || null;

        // --- NOUVEAUTÉ : Le statut de l'élément ---
        this.status = data.status || null; // Contiendra { id: X, name: "LeNom" } ou null
    }

    /**
     * Récupère tous les actifs depuis la route globale
     */
    static async getAll(autoCheckDetails = true) {
        try {
            const response = await api.get('/assets/global');
            const rawData = response.data;
            const assetsList = [];

            if (Array.isArray(rawData)) {
                for (let i = 0; i < rawData.length; i++) {
                    const itemBrut = rawData[i];
                    const nouvelAsset = new Global(itemBrut);
                    assetsList.push(nouvelAsset);
                }
            }

            // Si autoCheckDetails est true, on charge les détails (gabarit + statut)
            if (autoCheckDetails && assetsList.length > 0) {
                for (let i = 0; i < assetsList.length; i++) {
                    await assetsList[i].loadFullDetails();
                }
            }

            return assetsList;
        } catch (error) {
            console.error("Erreur dans Global.getAll :", error);
            throw error;
        }
    }

    /**
     * Détermine si l'élément est un gabarit
     */
    isTemplate() {
        if (this.is_template !== null) return this.is_template;
        if (this.template_name) return true;
        return null;
    }

    /**
     * NOUVEAUTÉ : Retourne le nom du statut (ex: "satut1", "En production", etc.)
     * @returns {string} Le nom du statut ou un texte de remplacement
     */
    getStatusName() {
        if (this.status && this.status.name) {
            return this.status.name;
        }
        return "Aucun statut";
    }

    /**
     * Interroge l'API spécifique pour charger le Gabarit ET le Statut d'un coup
     */
    async loadFullDetails() {
        // Si on a déjà chargé le statut et le template, on évite un appel API pour rien
        if (this.is_template !== null && this.status !== null) {
            return;
        }

        try {
            // Appel vers l'API spécifique (ex: /Computer/3)
            const response = await api.get(`/assets/${this._itemtype}/${this.id}`);

            // 1. On stocke les infos du gabarit
            this.is_template = !!response.data.is_template;
            this.template_name = response.data.template_name || null;
            console.log('is template: ', this.is_template);
            // 2. On stocke les infos du statut récupéré
            this.status = response.data.status || null;

        } catch (error) {
            console.error(`Impossible de charger les détails pour l'ID ${this.id}`, error);
        }
    }

    filtrer(elements, attribute, value) {
        return elements.filter(element => element[attribute] === value);
    }
}