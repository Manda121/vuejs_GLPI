import { apisqlite } from '@/apisqlite.js'

export class CostSqlite {
    constructor(data = {}) {
        this.id = data.id ?? null
        this.id_ticket = data.id_ticket ?? null
        this.cost = typeof data.cost === 'number' ? data.cost : parseFloat(data.cost) || 0
    }

    /**
     * Récupère tous les coûts enregistrés dans SQLite
     */
    static async getAll() {
        try {
            const data = await apisqlite.get('/costs')
            const liste = Array.isArray(data) ? data : (data?.content ?? [])
            
            const listeCouts = [];
            for (let i = 0; i < liste.length; i++) {
                listeCouts.push(new CostSqlite(liste[i]));
            }
            return listeCouts;
        } catch (error) {
            console.error('[CostSqlite] Erreur getAll :', error)
            return []
        }
    }

    /**
     * Récupère tous les coûts SQLite associés à un ticket donné
     */
    static async getByTicketId(id_ticket) {
        try {
            const data = await apisqlite.get(`/costs/ticket/${id_ticket}`)
            const liste = Array.isArray(data) ? data : (data?.content ?? [])
            
            const listeCouts = [];
            for (let i = 0; i < liste.length; i++) {
                listeCouts.push(new CostSqlite(liste[i]));
            }
            return listeCouts;
        } catch (error) {
            console.warn(`[CostSqlite] Aucun coût SQLite pour le ticket ${id_ticket} :`, error.message)
            return []
        }
    }

    /**
     * Calcule la somme totale des coûts SQLite pour un ticket donné avec une boucle for simple
     */
    static async getSumByTicketId(id_ticket) {
        const couts = await CostSqlite.getByTicketId(id_ticket)
        let total = 0;
        for (let i = 0; i < couts.length; i++) {
            total = total + couts[i].cost;
        }
        return total;
    }

    static async getLastByTicketId(id_ticket) {
        const couts = await CostSqlite.getByTicketId(id_ticket)
        let total = 0;
        for (let i = 0; i < couts.length; i++) {
            total = couts[i].cost;
        }
        return total;
    }

    /**
     * Crée un nouveau coût dans SQLite
     */
    static async create(id_ticket, cost) {
        const payload = {
            id_ticket: Number(id_ticket),
            cost: parseFloat(cost)
        }
        console.log('65 - ', payload);
        const data = await apisqlite.post('/costs', payload)
        return new CostSqlite(data)
    }

    /**
     * Supprime un coût SQLite par son identifiant
     */
    static async deleteById(id) {
        await apisqlite.delete(`/costs/${id}`)
    }

    /**
     * Persiste ce coût dans SQLite
     */
    async save() {
        const saved = await CostSqlite.create(this.id_ticket, this.cost)
        this.id = saved.id
        return this
    }

    /**
     * Supprime cette instance de coût dans SQLite
     */
    async delete() {
        if (!this.id) throw new Error('[CostSqlite] Impossible de supprimer : id manquant.')
        await CostSqlite.deleteById(this.id)
        this.id = null
    }

    static async purge() {
        const liste = await CostSqlite.getAll();
        for (let i = 0; i < liste.length; i++) {
            // console.log(liste[i]);
            await CostSqlite.deleteById(liste[i].id);
        }
    }
}