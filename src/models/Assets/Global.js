// src/models/Global.js
import api from '@/api';
import { apirest } from '@/apirest';
import Manufacturer from '@/models/Dropdowns/Manufacturer';
import Model from '@/models/Dropdowns/Models';
import Location from '@/models/Dropdowns/Location';
import State from '@/models/Dropdowns/State';
import User from '@/models/Administration/User';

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

    /**
     * Recherche un élément par son nom parmi tous les actifs
     * @param {string} name - Nom de l'élément à rechercher
     * @returns {Global|null}
     */
    static async findByName(name) {
        if (!name || !name.trim()) return null;
        const normalizedName = name.trim().toLowerCase();
        try {
            const elements = await Global.getAll(false);
            return elements.find(el => el.name && el.name.toLowerCase() === normalizedName) || null;
        } catch (error) {
            console.error(`Erreur lors de la recherche de l'élément "${name}" :`, error);
            return null;
        }
    }

    static async getById(id) {
        try {
            const elements = await Global.getAll(false);
            return elements.find(el => el.id && el.id == id) || null;
        } catch (error) {
            console.error(`Erreur lors de la recherche de l'élément "${id}" :`, error);
            return null;
        }
    }

    /**
     * Crée un élément à partir d'une ligne CSV, en résolvant toutes les dépendances
     * @param {Object} row - { Name, Status, Location, Manufacturer, Item_Type, Model, Inventory_Number, User }
     * @returns {Object} Résultat de la création
     */
    static async createFromCsv(row) {
        const itemtype = row.Item_Type || 'Computer';

        // 1. Résolution des entités dépendantes (création automatique si inexistantes)
        const [state, location, manufacturer, model, user] = await Promise.all([
            row.Status ? State.findOrCreate(row.Status) : Promise.resolve(null),
            row.Location ? Location.findOrCreate(row.Location) : Promise.resolve(null),
            row.Manufacturer ? Manufacturer.findOrCreate(row.Manufacturer) : Promise.resolve(null),
            row.Model ? Model.findOrCreate(row.Model, itemtype) : Promise.resolve(null),
            row.User ? User.findOrCreate(row.User) : Promise.resolve(null),
        ]);

        // 2. Construction du payload pour la création de l'élément
        const input = {
            name: row.Name,
            otherserial: row.Inventory_Number || '',
        };

        if (state) input.states_id = state.id;
        if (location) input.locations_id = location.id;
        if (manufacturer) input.manufacturers_id = manufacturer.id;
        if (user) input.users_id = user.id;

        // Le champ modèle dépend du type d'élément (ex: computermodels_id, monitormodels_id)
        if (model) {
            const modelField = `${itemtype.toLowerCase()}models_id`;
            input[modelField] = model.id;
        }

        // 3. Création via l'API REST v1
        const payload = { input };
        const response = await apirest.post(`/${itemtype}`, payload);
        return response;
    }

    /**
     * Récupère le nombre total d'éléments (en excluant strictement les templates)
     * @returns {Promise<number>} Le nombre total d'actifs réels
     */
    static async getTotalCount(elements) {
        try {
            // Récupère tous les éléments sans charger les détails lourds
            // const elements = await Global.getAll(true);

            // Filtre pour exclure tout ce qui est marqué comme template (1, true, ou via la méthode)
            const actifsReels = elements.filter(el => {
                const estTemplate = el.is_template === 1 || el.is_template === true || el.isTemplate() === true;
                return !estTemplate;
            });

            return actifsReels.length;
        } catch (error) {
            console.error("Erreur dans Global.getTotalCount :", error);
            return 0;
        }
    }

    /**
     * Récupère le nombre d'éléments pour un type spécifique (en excluant strictement les templates)
     * @param {string} type - Le type d'élément à compter (ex: 'Computer', 'Monitor')
     * @returns {Promise<number>} Le nombre d'éléments correspondant à ce type
     */
    static async getCountByType(elements, type) {
        if (!type) return 0;

        try {
            // Récupère tous les éléments sans charger les détails lourds
            // const elements = await Global.getAll(true);

            // Filtre par type ET exclut strictement les templates
            const elementsFiltrés = elements.filter(el => {
                const correspondAuType = el._itemtype === type;
                const estTemplate = el.is_template === 1 || el.is_template === true || el.isTemplate() === true;

                return correspondAuType && !estTemplate;
            });

            return elementsFiltrés.length;
        } catch (error) {
            console.error(`Erreur dans Global.getCountByType pour le type ${type} :`, error);
            return 0;
        }
    }

    /**
     * Supprime définitivement l'élément de GLPI (Purge physique)
     * @returns {Promise<boolean>} true si la suppression a réussi
     */
    async purge() {
        if (!this.id || !this._itemtype) {
            console.error("Impossible de supprimer : ID ou _itemtype manquant.");
            return false;
        }

        try {
            // On passe force_purge=1 directement en paramètre d'URL (Query Param)
            // C'est la méthode la plus fiable avec l'API GLPI pour forcer la suppression physique
            const url = `/${this._itemtype}/${this.id}?force_purge=true`;

            // On lance le DELETE sans body, tout est dans l'URL
            await apirest.delete(url);

            console.log(`Élément ${this._itemtype} ID ${this.id} purgé définitivement de la base.`);
            return true;
        } catch (error) {
            console.error(`Erreur lors de la purge de l'élément ID ${this.id} :`, error);
            throw error;
        }
    }

    async resetAll(elements_type) {
        // 1. On récupère les éléments
        const tousLesElements = await Global.getAll(false);

        // 2. On filtre par type
        // (Si votre API /assets/global retourne aussi les éléments où is_deleted est true, ils seront inclus)
        const elementsASupprimer = tousLesElements.filter(item => elements_type.includes(item._itemtype));

        if (elementsASupprimer.length === 0) {
            alert("Aucun élément trouvé pour ces types (ils sont peut-être déjà purgés ou masqués).");
            return;
        }

        // 3. Purge en parallèle
        await Promise.all(
            elementsASupprimer.map(item => item.purge().catch(err => console.error(err)))
        );
    }
}