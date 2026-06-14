import { apisqlite } from '@/apisqlite.js'
import Cost from '../Assistances/Cost'
import Ticket from '../Assistances/Ticket'
import { CostSqlite } from './CostSqlite'

export class ReouvertureSqlite {
    constructor(data = {}) {
        this.id = data.id ?? null
        this.id_ticket = data.id_ticket ?? null
        this.reouverture = typeof data.reouverture === 'number' ? data.reouverture : parseFloat(data.reouverture) || 0
    }

    /**
     * Récupère tous les coûts enregistrés dans SQLite
     */
    static async getAll() {
        try {
            const data = await apisqlite.get('/reouvertures')
            const liste = Array.isArray(data) ? data : (data?.content ?? [])

            const listeCouts = [];
            for (let i = 0; i < liste.length; i++) {
                listeCouts.push(new ReouvertureSqlite(liste[i]));
            }
            return listeCouts;
        } catch (error) {
            console.error('[reouvertureSqlite] Erreur getAll :', error)
            return []
        }
    }

    /**
     * Récupère tous les coûts SQLite associés à un ticket donné
     */
    static async getByTicketId(id_ticket) {
        try {
            const data = await apisqlite.get(`/reouvertures/ticket/${id_ticket}`)
            const liste = Array.isArray(data) ? data : (data?.content ?? [])

            const listeCouts = [];
            for (let i = 0; i < liste.length; i++) {
                listeCouts.push(new ReouvertureSqlite(liste[i]));
            }
            return listeCouts;
        } catch (error) {
            console.warn(`[reouvertureSqlite] Aucun coût SQLite pour le ticket ${id_ticket} :`, error.message)
            return []
        }
    }

    /**
     * Calcule la somme totale des coûts SQLite pour un ticket donné avec une boucle for simple
     */
    static async getSumByTicketId(id_ticket) {
        const couts = await ReouvertureSqlite.getByTicketId(id_ticket)
        let total = 0;
        for (let i = 0; i < couts.length; i++) {
            total = total + couts[i].reouverture;
        }
        return total;
    }

    static async getLastByTicketId(id_ticket) {
        const couts = await ReouvertureSqlite.getByTicketId(id_ticket)
        let total = 0;
        for (let i = 0; i < couts.length; i++) {
            total = couts[i].reouverture;
        }
        return total;
    }

    /**
     * Crée un nouveau coût dans SQLite
     */
    static async create(id_ticket, reouverture) {
        const ticket = await Ticket.getById(id_ticket);
        console.log('ticket dans reouvertureSqlite.create : ', ticket);
        const costs = await Cost.getByTicketId(id_ticket);
        console.log('cost dans reouvertureSqlite.create : ', costs);
        let totalCostWithSqlite = 0;
        // for (let i = 0; i < costs.length; i++) {
        //     totalCostWithSqlite = totalCostWithSqlite + costs[i].totalCost;
        // }
        console.log('totalCostWithSqlite dans reouvertureSqlite.create : ', totalCostWithSqlite);

        const costSqlite = await CostSqlite.getLastByTicketId(id_ticket);
        console.log('costSqlite dans totalCostWithSqlite : ', costSqlite);
        let reouvertureSqlite = await ReouvertureSqlite.getLastByTicketId(id_ticket);
        console.log('reouvertureSqlite dans totalCostWithSqlite : ', reouvertureSqlite);

        totalCostWithSqlite = totalCostWithSqlite + costSqlite + reouvertureSqlite;
        console.log('totalCostWithSqlite FINAL dans reouvertureSqlite.create : ', totalCostWithSqlite);

        let reouvertureF = Number(totalCostWithSqlite) * Number(reouverture) / 100;
        reouvertureF = reouvertureF.toFixed(2);
        console.log('reouvertureF dans reouvertureSqlite.create : ', reouvertureF);
        const payload = {
            id_ticket: Number(id_ticket),
            reouverture: parseFloat(reouvertureF)
        }
        const data = await apisqlite.post('/reouvertures', payload)
        return new ReouvertureSqlite(data)
    }

    /**
     * Supprime un coût SQLite par son identifiant
     */
    static async deleteById(id) {
        await apisqlite.delete(`/reouvertures/${id}`)
    }

    /**
     * Persiste ce coût dans SQLite
     */
    async save() {
        const saved = await ReouvertureSqlite.create(this.id_ticket, this.reouverture)
        this.id = saved.id
        return this
    }

    /**
     * Supprime cette instance de coût dans SQLite
     */
    async delete() {
        if (!this.id) throw new Error('[reouvertureSqlite] Impossible de supprimer : id manquant.')
        await ReouvertureSqlite.deleteById(this.id)
        this.id = null
    }

    static async purge() {
        const liste = await ReouvertureSqlite.getAll();
        for (let i = 0; i < liste.length; i++) {
            // console.log(liste[i]);
            await ReouvertureSqlite.deleteById(liste[i].id);
        }
    }
}