// src/models/Sqlite/CostSqlite.js
// Modèle orienté objet pour la gestion des coûts via l'API SQLite (Spring Boot)
// Correspond à l'entité Cost { id, id_ticket, cost }

import { apisqlite } from '@/apisqlite.js'

export class CostSqlite {
    /**
     * @param {Object} data
     * @param {number} data.id       - Identifiant auto-généré
     * @param {number} data.id_ticket - Identifiant du ticket GLPI associé
     * @param {number} data.cost     - Valeur du coût saisi manuellement
     */
    constructor(data = {}) {
        this.id = data.id ?? null
        this.id_ticket = data.id_ticket ?? null
        this.cost = typeof data.cost === 'number' ? data.cost : parseFloat(data.cost) || 0
    }

    // ----------------------------------------------------------------
    // MÉTHODES DE CLASSE (statiques)
    // ----------------------------------------------------------------

    /**
     * Récupère tous les coûts enregistrés dans SQLite
     * @returns {Promise<CostSqlite[]>}
     */
    static async getAll() {
        try {
            const data = await apisqlite.get('/costs')
            const liste = Array.isArray(data) ? data : (data?.content ?? [])
            return liste.map(item => new CostSqlite(item))
        } catch (error) {
            console.error('[CostSqlite] Erreur getAll :', error)
            return []
        }
    }

    /**
     * Récupère tous les coûts SQLite associés à un ticket donné
     * @param {number} id_ticket
     * @returns {Promise<CostSqlite[]>}
     */
    static async getByTicketId(id_ticket) {
        try {
            const data = await apisqlite.get(`/costs/ticket/${id_ticket}`)
            const liste = Array.isArray(data) ? data : (data?.content ?? [])
            return liste.map(item => new CostSqlite(item))
        } catch (error) {
            // Certaines API retournent 404 si aucun coût trouvé — on renvoie []
            console.warn(`[CostSqlite] Aucun coût SQLite pour le ticket ${id_ticket} :`, error.message)
            return []
        }
    }

    /**
     * Calcule la somme totale des coûts SQLite pour un ticket donné
     * @param {number} id_ticket
     * @returns {Promise<number>}
     */
    static async getSumByTicketId(id_ticket) {
        const couts = await CostSqlite.getByTicketId(id_ticket)
        return couts.reduce((acc, c) => acc + c.cost, 0)
    }

    /**
     * Construit une Map<ticketId, totalCostSqlite> à partir de tous les coûts SQLite.
     * Symétrique à Cost.getCostMapByTicket() pour les coûts GLPI.
     * @returns {Promise<Map<number, number>>}
     */
    static async getCostMapByTicket() {
        const couts = await CostSqlite.getAll()
        const map = new Map()
        for (const c of couts) {
            if (c.id_ticket == null) continue
            const tid = Number(c.id_ticket)
            map.set(tid, (map.get(tid) ?? 0) + c.cost)
        }
        return map
    }

    /**
     * Crée un nouveau coût dans SQLite
     * @param {number} id_ticket - Identifiant du ticket GLPI
     * @param {number} cost      - Valeur du coût
     * @returns {Promise<CostSqlite>}
     */
    static async create(id_ticket, cost) {
        const payload = {
            id_ticket: Number(id_ticket),
            cost: parseFloat(cost)
        }
        const data = await apisqlite.post('/costs', payload)
        return new CostSqlite(data)
    }

    /**
     * Supprime un coût SQLite par son identifiant
     * @param {number} id
     * @returns {Promise<void>}
     */
    static async deleteById(id) {
        await apisqlite.delete(`/costs/${id}`)
    }

    // ----------------------------------------------------------------
    // MÉTHODES D'INSTANCE
    // ----------------------------------------------------------------

    /**
     * Persiste ce coût dans SQLite (création uniquement si pas d'id)
     * @returns {Promise<CostSqlite>}
     */
    async save() {
        const saved = await CostSqlite.create(this.id_ticket, this.cost)
        this.id = saved.id
        return this
    }

    /**
     * Supprime cette instance de coût dans SQLite
     * @returns {Promise<void>}
     */
    async delete() {
        if (!this.id) throw new Error('[CostSqlite] Impossible de supprimer : id manquant.')
        await CostSqlite.deleteById(this.id)
        this.id = null
    }
}
