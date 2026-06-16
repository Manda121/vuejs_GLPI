import { Global } from '../Assets/Global.js'
import Ticket from './Ticket.js'
import Cost from './Cost.js'
import Item_Ticket from './Item_Ticket.js'
import { CostSqlite } from '../Sqlite/CostSqlite.js'
import { ReouvertureSqlite } from '../Sqlite/ReouvertureSqlite.js'

export class ElementCoutResume {

    // On initialise toutes les valeurs numériques par défaut à 0
    constructor(element, coutGlpi = 0, coutSqlite = 0, reouvertureSqlite = 0, item) {
        this.element = element;
        this.coutGlpi = coutGlpi;
        this.coutSqlite = coutSqlite;
        this.reouvertureSqlite = reouvertureSqlite; 
        this.item = [];
    }

    /** Coût total = GLPI + SQLite */
    get total() {
        return this.coutGlpi + this.coutSqlite + this.reouvertureSqlite;
    }

    static async getAll() {
        // 1. On récupère toutes nos listes de base brute
        const elements = await Global.getAll(true);
        const tickets = await Ticket.getAll(false);
        const tousLesCoutsGlpi = await Cost.getAll();
        const tousLesCoutsSqlite = await CostSqlite.getAll();
        const touslesReouvertureSqlite = await ReouvertureSqlite.getAll();

        const resultats = [];

        // 2. Initialisation : On passe bien un 0 pour la réouverture par défaut
        for (let i = 0; i < elements.length; i++) {
            const el = elements[i];
            resultats.push(new ElementCoutResume(el, 0, 0, 0));
        }

        // 3. Parcourir chaque ticket un par un
        for (let i = 0; i < tickets.length; i++) {
            const ticket = tickets[i];

            let itemsDuTicket = [];
            try {
                itemsDuTicket = await Item_Ticket.getByTicketId(ticket.id);
            } catch (err) {
                continue;
            }

            const nombreElements = itemsDuTicket.length;
            if (nombreElements === 0) {
                continue; 
            }

            // B. Somme GLPI
            let totalGlpiDuTicket = 0;
            for (let j = 0; j < tousLesCoutsGlpi.length; j++) {
                const coutGlpi = tousLesCoutsGlpi[j];
                if (coutGlpi.ticketId === ticket.id) {
                    totalGlpiDuTicket = totalGlpiDuTicket + coutGlpi.totalCost;
                }
            }

            // C. Somme SQLite Coûts
            let totalSqliteDuTicket = 0;
            for (let k = 0; k < tousLesCoutsSqlite.length; k++) {
                const coutSqlite = tousLesCoutsSqlite[k];
                if (Number(coutSqlite.id_ticket) === ticket.id) {
                    totalSqliteDuTicket = totalSqliteDuTicket + coutSqlite.cost;
                }
            }
            
            // Somme SQLite Réouvertures
            let totalReouverture = 0;
            for (let k = 0; k < touslesReouvertureSqlite.length; k++) {
                const reouvertureSqlite = touslesReouvertureSqlite[k];
                if (Number(reouvertureSqlite.id_ticket) === ticket.id) {
                    // Attention à ce que .reouverture soit bien un nombre
                    totalReouverture = totalReouverture + (Number(reouvertureSqlite.reouverture) || 0);
                }
            }

            // D. Division équitable par le nombre d'éléments liés au ticket
            const partGlpiParElement = totalGlpiDuTicket / nombreElements;
            const partSqliteParElement = totalSqliteDuTicket / nombreElements;
            const partReouvertureParElement = totalReouverture / nombreElements;
            let item = [];
            // E. Distribution aux éléments correspondants
            for (let m = 0; m < itemsDuTicket.length; m++) {
                const itemAssocie = itemsDuTicket[m];
                let trouve = false;

                for (let r = 0; r < resultats.length; r++) {
                    const resume = resultats[r];
                    
                    if (resume.element._itemtype === itemAssocie.itemtype && resume.element.id === itemAssocie.items_id) {
                        resume.coutGlpi = resume.coutGlpi + partGlpiParElement;
                        resume.coutSqlite = resume.coutSqlite + partSqliteParElement;
                        // CORRECTION : On incrémente la bonne propriété initialisée à 0
                        resume.reouvertureSqlite = resume.reouvertureSqlite + partReouvertureParElement;
                        trouve = true;
                        resume.item.push(itemAssocie);
                        console.log('id_item: ', itemAssocie.items_id, ' cost: ', partSqliteParElement, ' reouverture: ', partReouvertureParElement);
                        break; 
                    }
                }

                // Cas équipement orphelin / supprimé de GLPI global
                if (trouve === false) {
                    const elementInconnu = new Global({
                        id: itemAssocie.items_id,
                        _itemtype: itemAssocie.itemtype,
                        name: `Élément #${itemAssocie.items_id} (${itemAssocie.itemtype})`
                    });
                    
                    // CORRECTION : On passe correctement les 4 paramètres au constructeur
                    const nouveauResume = new ElementCoutResume(
                        elementInconnu, 
                        partGlpiParElement, 
                        partSqliteParElement, 
                        partReouvertureParElement
                    );
                    resultats.push(nouveauResume);
                }
            }
        }

        return resultats;
    }
}