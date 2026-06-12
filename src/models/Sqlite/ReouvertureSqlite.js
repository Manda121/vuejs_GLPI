import { apisqlite } from '@/apisqlite.js'
import Cost from '../Assistances/Cost'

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
            const data = await apisqlite.get('/Reouvertures')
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
            const data = await apisqlite.get(`/Reouvertures/ticket/${id_ticket}`)
            const liste = Array.isArray(data) ? data : (data?.content ?? [])
            
            const listeCouts = [];
            for (let i = 0; i < liste.length; i++) {
                listeCouts.push(new reouvertureSqlite(liste[i]));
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
        const couts = await reouvertureSqlite.getByTicketId(id_ticket)
        let total = 0;
        for (let i = 0; i < couts.length; i++) {
            total = total + couts[i].reouverture;
        }
        return total;
    }

    /**
     * Crée un nouveau coût dans SQLite
     */
    static async create(id_ticket, reouverture) {
        const ticket = await getByTicketId(id_ticket);
        costtotal = ticket.totalCost;
        reouverture = costtotal * reouverture / 100;
        const payload = {
            id_ticket: Number(id_ticket),
            reouverture: parseFloat(reouverture)
        }
        const data = await apisqlite.post('/Reouvertures', payload)
        return new ReouvertureSqlite(data)
    }

    /**
     * Supprime un coût SQLite par son identifiant
     */
    static async deleteById(id) {
        await apisqlite.delete(`/Reouvertures/${id}`)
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