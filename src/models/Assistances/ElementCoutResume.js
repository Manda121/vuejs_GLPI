// src/models/Assistances/ElementCoutResume.js
// Classe orientée objet qui regroupe, pour chaque élément GLPI :
//   - Son coût GLPI (part de chaque ticket, divisée par le nombre d'éléments du ticket)
//   - Son coût SQLite (même logique de division)
//   - Le total combiné
//
// Règle métier :
//   Si un ticket possède n éléments → chaque élément reçoit (coût du ticket) / n

import { Global } from '../Assets/Global.js'
import Ticket from './Ticket.js'
import Cost from './Cost.js'
import Item_Ticket from './Item_Ticket.js'
import { CostSqlite } from '../Sqlite/CostSqlite.js'

export class ElementCoutResume {

    /**
     * @param {Global} element     - L'élément GLPI (Computer, Monitor…)
     * @param {number} coutGlpi    - Part de coût GLPI accumulée sur tous les tickets
     * @param {number} coutSqlite  - Part de coût SQLite accumulée sur tous les tickets
     */
    constructor(element, coutGlpi = 0, coutSqlite = 0) {
        this.element = element
        this.coutGlpi = coutGlpi
        this.coutSqlite = coutSqlite
    }

    /** Coût total = GLPI + SQLite */
    get total() {
        return this.coutGlpi + this.coutSqlite
    }

    // ----------------------------------------------------------------
    // Méthode statique principale : charge et agrège tout
    // ----------------------------------------------------------------

    /**
     * Retourne un tableau d'ElementCoutResume, un par élément unique.
     *
     * Algorithme :
     *   1. Charger en parallèle : éléments, tickets, coûts GLPI, coûts SQLite
     *   2. Pour chaque ticket, charger ses Item_Ticket (éléments liés)
     *   3. Pour chaque ticket avec n éléments :
     *        part GLPI  de cet élément += coûtGlpiDuTicket  / n
     *        part SQLite de cet élément += coûtSqliteDuTicket / n
     *   4. Construire un ElementCoutResume par élément unique
     *
     * @returns {Promise<ElementCoutResume[]>}
     */
    static async getAll() {
        // 1. Chargements parallèles
        const [elements, tickets, glpiCostMap, sqliteCostMap] = await Promise.all([
            Global.getAll(true),
            Ticket.getAll(false),
            Cost.getCostMapByTicket(),        // Map<ticketId, totalGlpi>
            CostSqlite.getCostMapByTicket()   // Map<ticketId, totalSqlite>
        ])

        // 2. Pour chaque ticket, charger les éléments associés
        //    et accumuler les coûts par clé unique « itemtype:::items_id »
        const accGlpi = new Map()   // clé → coût GLPI accumulé
        const accSqlite = new Map()   // clé → coût SQLite accumulé

        await Promise.all(
            tickets.map(async (ticket) => {
                let items = []
                try {
                    items = await Item_Ticket.getByTicketId(ticket.id)
                } catch {
                    // Ticket sans éléments ou erreur réseau → on ignore
                    return
                }

                const n = items.length
                if (n === 0) return

                const glpiTotal = glpiCostMap.get(ticket.id) ?? 0
                const sqliteTotal = sqliteCostMap.get(ticket.id) ?? 0

                // Part de chaque élément pour ce ticket
                const partGlpi = glpiTotal / n
                const partSqlite = sqliteTotal / n

                for (const item of items) {
                    const cle = ElementCoutResume._cle(item.itemtype, item.items_id)
                    accGlpi.set(cle, (accGlpi.get(cle) ?? 0) + partGlpi)
                    accSqlite.set(cle, (accSqlite.get(cle) ?? 0) + partSqlite)
                }
            })
        )

        // 3. Index des éléments GLPI pour retrouver l'objet Global complet
        const elementIndex = new Map()
        for (const el of elements) {
            elementIndex.set(ElementCoutResume._cle(el._itemtype, el.id), el)
        }

        // 4. Construire le résultat : un ElementCoutResume par élément unique
        const toutesLesCles = new Set([...accGlpi.keys(), ...accSqlite.keys()])
        const resultats = []

        for (const cle of toutesLesCles) {
            let element = elementIndex.get(cle)

            // Élément introuvable dans Global (ex: supprimé mais encore lié)
            if (!element) {
                const [itemtype, itemId] = ElementCoutResume._parseCle(cle)
                element = new Global({
                    id: itemId,
                    _itemtype: itemtype,
                    name: `Élément #${itemId} (${itemtype})`
                })
            }

            resultats.push(new ElementCoutResume(
                element,
                accGlpi.get(cle) ?? 0,
                accSqlite.get(cle) ?? 0
            ))
        }

        return resultats
    }

    // ----------------------------------------------------------------
    // Utilitaires privés
    // ----------------------------------------------------------------

    /**
     * Construit une clé unique pour un élément : « itemtype:::items_id »
     * Le séparateur ::: évite toute collision avec les noms de types GLPI
     */
    static _cle(itemtype, itemId) {
        return `${itemtype}:::${itemId}`
    }

    /**
     * Parse une clé « itemtype:::items_id » en [itemtype, Number(items_id)]
     */
    static _parseCle(cle) {
        const idx = cle.indexOf(':::')
        return [cle.substring(0, idx), Number(cle.substring(idx + 3))]
    }
}
