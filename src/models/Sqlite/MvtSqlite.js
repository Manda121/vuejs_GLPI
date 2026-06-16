import { apisqlite } from '@/apisqlite.js'
import Item_Ticket from '@/models/Assistances/Item_Ticket'
import Cost from '@/models/Assistances/Cost.js';

export class MvtSqlite {
    constructor(data = {}) {
        this.id = data.id ?? null
        this.id_ticket = data.id_ticket ?? null
        this.valeur = typeof data.valeur === 'number' ? data.valeur : parseFloat(data.valeur) || 0
        this.id_item = data.id_item ?? null
        this.categorie = data.categorie ?? null
        this.type = data.type ?? null
        this.groupe = data.groupe ?? null // Stocke le timestamp de groupe (Long)
    }

    /**
     * Récupère tous les mouvements enregistrés dans SQLite
     */
    static async getAll() {
        try {
            const data = await apisqlite.get('/mvts')
            const liste = Array.isArray(data) ? data : (data?.content ?? [])

            const listeMvts = [];
            for (let i = 0; i < liste.length; i++) {
                listeMvts.push(new MvtSqlite(liste[i]));
            }
            return listeMvts;
        } catch (error) {
            console.error('[MvtSqlite] Erreur getAll :', error)
            return []
        }
    }

    /**
     * Récupère tous les mouvements SQLite associés à un ticket donné
     */
    static async getByTicketId(id_ticket) {
        try {
            const data = await apisqlite.get(`/mvts/ticket/${id_ticket}`)
            const liste = Array.isArray(data) ? data : (data?.content ?? [])

            const listeMvts = [];
            for (let i = 0; i < liste.length; i++) {
                listeMvts.push(new MvtSqlite(liste[i]));
            }
            return listeMvts;
        } catch (error) {
            console.warn(`[MvtSqlite] Aucun mouvement SQLite pour le ticket ${id_ticket} :`, error.message)
            return []
        }
    }

    static async getByCategorie(categorie) {
        try {
            const data = await apisqlite.get(`/mvts/categorie/${categorie}`)
            // console.log('data: ', data);
            const liste = Array.isArray(data) ? data : (data?.content ?? [])
            const listeMvts = [];
            for (let i = 0; i < liste.length; i++) {
                listeMvts.push(new MvtSqlite(liste[i]));
            }
            return listeMvts;
        } catch (error) {
            console.warn(`[MvtSqlite] Aucun mouvement SQLite pour la catégorie ${categorie} :`, error.message)
            return []
        }
    }

    /**
     * Récupère la liste de toutes les catégories uniques (en chaînes de caractères)
     */
    static async getAllCategories() {
        try {
            // Appelle la route Spring Boot qui renvoie List<String>
            const data = await apisqlite.get('/mvts/categories')
            
            // On s'assure que c'est bien un tableau, sinon on renvoie un tableau vide
            return Array.isArray(data) ? data : []
        } catch (error) {
            console.error('[MvtSqlite] Erreur getAllCategories :', error)
            return []
        }
    }

    /**
     * Crée un lot de mouvements pour chaque item lié au ticket dans SQLite
     */
    static async create(id_ticket, valeur, type) {

        try {
            const groupe = Date.now();
            const itemsDuTicket = await Item_Ticket.getByTicketId(id_ticket);
            const mouvementsCrees = [];
            const nombre_element = itemsDuTicket.length;
            let total_glpi = 0;
            
            const glpi = await apisqlite.get(`/mvts/ticket/${id_ticket}/glpi`);
            // console.log('Mouvements GLPI récupérés :', glpi);
            if (glpi.length <= 0) {
            // console.log('mbola tss :', glpi);

                const cost = await Cost.getByTicketId(id_ticket);
                for (let i = 0; i < cost.length; i++) {
                    total_glpi += cost[i].totalCost;
                }
                // console.log('Coûts GLPI récupérés :', total_glpi);
            }
            
            valeur = valeur / nombre_element;
            total_glpi = total_glpi / nombre_element;

            for (let i = 0; i < itemsDuTicket.length; i++) {
                const item = itemsDuTicket[i];
                const id_item = item.items_id;
                const categorie = item.itemtype;

                if (total_glpi > 0) {
                    const payload = {
                    id_ticket: id_ticket ? Number(id_ticket) : null,
                    valeur: parseFloat(total_glpi),
                    id_item: id_item ? Number(id_item) : null,
                    categorie: categorie,
                    // groupe: groupe,
                    type: "glpi"
                };

                const data = await apisqlite.post('/mvts', payload);
                mouvementsCrees.push(new MvtSqlite(data));
                }

                const payload = {
                    id_ticket: id_ticket ? Number(id_ticket) : null,
                    valeur: parseFloat(valeur),
                    id_item: id_item ? Number(id_item) : null,
                    categorie: categorie,
                    groupe: groupe,
                    type: type
                };

                const data = await apisqlite.post('/mvts', payload);
                mouvementsCrees.push(new MvtSqlite(data));
            }

            return mouvementsCrees.length > 0 ? mouvementsCrees[0] : null;
        } catch (error) {
            console.error('[MvtSqlite] Erreur lors de la création du lot de mouvements :', error);
            throw error;
        }
    }

    /**
     * Récupère la liste des tout derniers mouvements pour chaque item d'un ticket spécifié
     */
    static async getLastMovementsByTicketId(id_ticket) {
        try {
            // Appelle la nouvelle route dédiée aux derniers mouvements
            const data = await apisqlite.get(`/mvts/ticket/${id_ticket}/last`)
            const liste = Array.isArray(data) ? data : (data?.content ?? [])

            const listeDerniersMvts = [];
            for (let i = 0; i < liste.length; i++) {
                listeDerniersMvts.push(new MvtSqlite(liste[i]));
            }
            return listeDerniersMvts;
        } catch (error) {
            console.error(`[MvtSqlite] Erreur getLastMovementsByTicketId pour le ticket ${id_ticket} :`, error)
            return []
        }
    }

    static async Annuler(id_ticket) {
        try {
            const last_mvt = await MvtSqlite.getLastMovementsByTicketId(id_ticket);
            let sum = 0;
            for (let i = 0; i < last_mvt.length; i++) {
                const mvt = last_mvt[i];
                sum += mvt.valeur;
            }

            return await MvtSqlite.create(id_ticket, -sum, 'annulation');
        } catch (err) {
            console.log(err);
        }
    }

    static async Reouverture(id_ticket, valeur) {
        try {
            const last_mvt = await MvtSqlite.getLastMovementsByTicketId(id_ticket);
            let sum = 0;
            for (let i = 0; i < last_mvt.length; i++) {
                const mvt = last_mvt[i];
                sum += mvt.valeur;
            }

            sum = sum * valeur / 100;

            return await MvtSqlite.create(id_ticket, sum, 'reouverture');
        } catch (err) {
            console.log(err);
        }
    }

    /**
     * Supprime un mouvement SQLite par son identifiant
     */
    static async deleteById(id) {
        await apisqlite.delete(`/mvts/${id}`)
    }

    /**
     * Persiste ce mouvement dans SQLite
     * Remarque : Vu que create() s'occupe de chercher les sous-items tout seul,
     * l'appel est grandement simplifié !
     */
    async save() {
        if (!this.id_ticket) throw new Error('[MvtSqlite] id_ticket manquant pour sauvegarder.')

        const saved = await MvtSqlite.create(this.id_ticket, this.valeur, this.type)
        if (saved) {
            this.id = saved.id;
            this.groupe = saved.groupe;
        }
        return this
    }

    /**
     * Supprime cette instance de mouvement dans SQLite
     */
    async delete() {
        if (!this.id) throw new Error('[MvtSqlite] Impossible de supprimer : id manquant.')
        await MvtSqlite.deleteById(this.id)
        this.id = null
    }

    /**
     * Supprime absolument tous les mouvements (Purge complète)
     */
    static async purge() {
        const liste = await MvtSqlite.getAll();
        for (let i = 0; i < liste.length; i++) {
            await MvtSqlite.deleteById(liste[i].id);
        }
    }
}