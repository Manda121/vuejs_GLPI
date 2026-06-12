import { Global } from '../Assets/Global.js'
import Ticket from './Ticket.js'
import Cost from './Cost.js'
import Item_Ticket from './Item_Ticket.js'
import { CostSqlite } from '../Sqlite/CostSqlite.js'
import { ReouvertureSqlite } from '../Sqlite/ReouvertureSqlite.js'

export class ElementCoutResume {

    constructor(element, coutGlpi = 0, coutSqlite = 0, reouvertureSqlite) {
        this.element = element
        this.coutGlpi = coutGlpi
        this.coutSqlite = coutSqlite
        this.reouvertureSqlite = reouvertureSqlite;
    }

    /** Coût total = GLPI + SQLite */
    get total() {
        return this.coutGlpi + this.coutSqlite
    }

    /**
     * Version simplifiée débutant : que des boucles FOR et des Tableaux
     */
    static async getAll() {
        // 1. On récupère toutes nos listes de base brute
        const elements = await Global.getAll(true);
        const tickets = await Ticket.getAll(false);
        const tousLesCoutsGlpi = await Cost.getAll();
        const tousLesCoutsSqlite = await CostSqlite.getAll();
        const touslesReouvertureSqlite = await ReouvertureSqlite.getAll();

        // Ce tableau contiendra nos objets finaux de résumé
        const resultats = [];

        // 2. Créer la liste des résumés de base pour chaque élément GLPI existant
        for (let i = 0; i < elements.length; i++) {
            const el = elements[i];
            resultats.push(new ElementCoutResume(el, 0, 0));
        }

        // 3. Parcourir chaque ticket un par un pour calculer et distribuer ses coûts
        for (let i = 0; i < tickets.length; i++) {
            const ticket = tickets[i];

            // A. Trouver tous les équipements (items) associés à ce ticket
            let itemsDuTicket = [];
            try {
                itemsDuTicket = await Item_Ticket.getByTicketId(ticket.id);
            } catch (err) {
                // Si pas d'éléments ou erreur, on passe simplement au ticket suivant
                continue;
            }

            const nombreElements = itemsDuTicket.length;
            if (nombreElements === 0) {
                continue; // Aucun élément lié à ce ticket, on passe
            }

            // B. Calculer la somme totale GLPI pour CE ticket (Boucle For Simple)
            let totalGlpiDuTicket = 0;
            for (let j = 0; j < tousLesCoutsGlpi.length; j++) {
                const coutGlpi = tousLesCoutsGlpi[j];
                if (coutGlpi.ticketId === ticket.id) {
                    totalGlpiDuTicket = totalGlpiDuTicket + coutGlpi.totalCost;
                }
            }

            // C. Calculer la somme totale SQLite pour CE ticket (Boucle For Simple)
            let totalSqliteDuTicket = 0;

            let totalReouverture = 0;
            for (let k = 0; k < tousLesCoutsSqlite.length; k++) {
                const coutSqlite = tousLesCoutsSqlite[k];
                if (Number(coutSqlite.id_ticket) === ticket.id) {
                    totalSqliteDuTicket = totalSqliteDuTicket + coutSqlite.cost;
                }
                
            }
            
            for (let k = 0; k < touslesReouvertureSqlite.length; k++) {
                const reouvertureSqlite = touslesReouvertureSqlite[k];
                if (Number(reouvertureSqlite.id_ticket) === ticket.id) {
                    console.log('reouverture2 ', reouvertureSqlite);
                    totalReouverture = totalReouverture + reouvertureSqlite.reouverture;
                }
            }

            console.log('total ', totalReouverture);

            // D. Diviser par le nombre d'éléments sur le ticket (Règle métier)
            const partGlpiParElement = totalGlpiDuTicket / nombreElements;
            const partSqliteParElement = totalSqliteDuTicket / nombreElements;
            const partReouverture = totalReouverture / nombreElements;

            // E. Distribuer ces parts aux éléments correspondants dans notre tableau 'resultats'
            for (let m = 0; m < itemsDuTicket.length; m++) {
                const itemAssocie = itemsDuTicket[m];

                // On cherche l'équipement dans notre tableau de résultats pour ajouter sa part
                let trouve = false;
                for (let r = 0; r < resultats.length; r++) {
                    const resume = resultats[r];
                    
                    // Si le type d'objet (Computer...) et l'ID correspondent
                    if (resume.element._itemtype === itemAssocie.itemtype && resume.element.id === itemAssocie.items_id) {
                        resume.coutGlpi = resume.coutGlpi + partGlpiParElement;
                        resume.coutSqlite = resume.coutSqlite + partSqliteParElement;
                        resume.reouverture = resume.reouvertureSqlite + partReouverture;
                        // console.log('solo: ', partReouverture);
                        trouve = true;
                        break; // Trouvé ! On quitte la recherche pour cet item
                    }
                }

                // Cas exceptionnel : L'équipement est lié au ticket mais n'existe plus dans la base globale
                if (trouve === false) {
                    const elementInconnu = new Global({
                        id: itemAssocie.items_id,
                        _itemtype: itemAssocie.itemtype,
                        name: `Élément #${itemAssocie.items_id} (${itemAssocie.itemtype})`
                    });
                    
                    const nouveauResume = new ElementCoutResume(elementInconnu, partGlpiParElement, partSqliteParElement, partReouverture);
                    console.log('solo ',nouveauResume.reouvertureSqlite);
                    resultats.push(nouveauResume);
                }
            }
        }

        return resultats;
    }
}