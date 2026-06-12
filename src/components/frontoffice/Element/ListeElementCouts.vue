<!--
  ListeElementCouts.vue
  Affiche la liste des éléments (items) de tickets GLPI avec :
    - Les coûts natifs GLPI (TicketCost)
    - Les coûts supplémentaires venant de l'API SQLite
    - Le total combiné
    - Si un ticket possède n éléments liés, le coût par élément = total / n
  Aucun CSS dans ce composant (styles gérés via theme.css global).
-->
<script setup>
import { ref, computed, onMounted } from 'vue'
import { Global }       from '@/models/Assets/Global.js'
import Item_Ticket      from '@/models/Assistances/Item_Ticket.js'
import Ticket           from '@/models/Assistances/Ticket.js'
import Cost             from '@/models/Assistances/Cost.js'
import { CostSqlite }   from '@/models/Sqlite/CostSqlite.js'
import Loading          from '@/components/inc/Loading.vue'
import Error            from '@/components/inc/Error.vue'

// ----------------------------------------------------------------
// Classe interne de données : représente une ligne du tableau
// ----------------------------------------------------------------
class LigneElementCout {
  /**
   * @param {Global}   element   - L'élément GLPI (ordinateur, moniteur…)
   * @param {number}   ticketId  - ID du ticket auquel l'élément est lié
   * @param {string}   ticketNom - Nom du ticket
   * @param {number}   glpiCost  - Total des coûts natifs GLPI pour ce ticket
   * @param {number}   sqliteCost- Total des coûts SQLite pour ce ticket
   * @param {number}   nbItems   - Nombre d'éléments liés à ce ticket
   */
  constructor(element, ticketId, ticketNom, glpiCost, sqliteCost, nbItems) {
    this.element    = element
    this.ticketId   = ticketId
    this.ticketNom  = ticketNom
    this.glpiCost   = glpiCost
    this.sqliteCost = sqliteCost
    this.nbItems    = nbItems
  }

  /** Coût total combiné (GLPI + SQLite) pour le ticket */
  get totalCout() {
    return this.glpiCost + this.sqliteCost
  }

  /**
   * Coût imputable à cet élément seul :
   * si le ticket a n éléments → total / n
   */
  get coutParElement() {
    if (!this.nbItems || this.nbItems === 0) return 0
    return this.totalCout / this.nbItems
  }
}

// ----------------------------------------------------------------
// États réactifs
// ----------------------------------------------------------------
const chargement = ref(false)
const erreur     = ref(null)
const lignes     = ref([])   // LigneElementCout[]

// ----------------------------------------------------------------
// Filtres
// ----------------------------------------------------------------
const filtreNom    = ref('')
const filtreTicket = ref('')

const lignesFiltrees = computed(() => {
  const nom    = filtreNom.value.trim().toLowerCase()
  const ticket = filtreTicket.value.trim().toLowerCase()

  return lignes.value.filter(l => {
    const okNom    = !nom    || (l.element.name || '').toLowerCase().includes(nom)
    const okTicket = !ticket || (l.ticketNom || '').toLowerCase().includes(ticket)
    return okNom && okTicket
  })
})

// ----------------------------------------------------------------
// Chargement des données
// ----------------------------------------------------------------

/**
 * Charge et assemble toutes les données :
 *  1. Tous les éléments GLPI (Global)
 *  2. Tous les tickets GLPI
 *  3. Associations Item_Ticket (quel élément appartient à quel ticket)
 *  4. Coûts natifs GLPI (Cost.getAll)
 *  5. Coûts SQLite (CostSqlite.getAll)
 * 
 * On construit ensuite une ligne par couple (élément, ticket).
 */
async function chargerDonnees() {
  chargement.value = true
  erreur.value     = null
  lignes.value     = []

  try {
    // ---- Chargements parallèles pour la performance ----
    const [elements, tickets, glpiCosts, sqliteCosts] = await Promise.all([
      Global.getAll(true),         // Éléments avec statut
      Ticket.getAll(false),        // Tickets sans items (on les chargera séparément)
      Cost.getAll(),               // Coûts natifs GLPI
      CostSqlite.getAll()          // Coûts supplémentaires SQLite
    ])

    // Indexer les tickets par id pour un accès O(1)
    const ticketIndex = new Map(tickets.map(t => [t.id, t]))

    // Indexer les coûts GLPI par ticket_id → somme totale
    const glpiCostParTicket = new Map()
    for (const c of glpiCosts) {
      const tid = c.ticket?.id ?? c.ticket
      if (tid == null) continue
      glpiCostParTicket.set(tid, (glpiCostParTicket.get(tid) ?? 0) + c.totalCost)
    }

    // Indexer les coûts SQLite par id_ticket → somme totale
    const sqliteCostParTicket = new Map()
    for (const c of sqliteCosts) {
      const tid = c.id_ticket
      if (tid == null) continue
      sqliteCostParTicket.set(tid, (sqliteCostParTicket.get(tid) ?? 0) + c.cost)
    }

    // Pour chaque ticket, charger les éléments associés (Item_Ticket)
    // On parallélise sur tous les tickets
    const itemTicketParTicket = new Map()
    await Promise.all(
      tickets.map(async ticket => {
        try {
          const items = await Item_Ticket.getByTicketId(ticket.id)
          itemTicketParTicket.set(ticket.id, items)
        } catch {
          itemTicketParTicket.set(ticket.id, [])
        }
      })
    )

    // Construire l'index élément par id pour retrouver l'objet Global
    const elementIndex = new Map(elements.map(el => [el.id, el]))

    // Construire les lignes : une ligne par (element, ticket)
    const nouvellesLignes = []

    for (const [ticketId, items] of itemTicketParTicket.entries()) {
      if (!items.length) continue

      const ticket     = ticketIndex.get(ticketId)
      const ticketNom  = ticket ? ticket.name : `Ticket #${ticketId}`
      const glpiCost   = glpiCostParTicket.get(ticketId)   ?? 0
      const sqliteCost = sqliteCostParTicket.get(ticketId) ?? 0
      const nbItems    = items.length

      for (const item of items) {
        const element = elementIndex.get(item.items_id) ?? new Global({
          id: item.items_id,
          name: `Élément #${item.items_id}`,
          _itemtype: item.itemtype
        })

        nouvellesLignes.push(
          new LigneElementCout(element, ticketId, ticketNom, glpiCost, sqliteCost, nbItems)
        )
      }
    }

    lignes.value = nouvellesLignes
  } catch (err) {
    console.error('[ListeElementCouts] Erreur lors du chargement :', err)
    erreur.value = 'Impossible de charger les données. Vérifiez l\'API GLPI et l\'API SQLite.'
  } finally {
    chargement.value = false
  }
}

// ----------------------------------------------------------------
// Formatage monétaire
// ----------------------------------------------------------------
function formatMontant(valeur) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2
  }).format(valeur)
}

// ----------------------------------------------------------------
// Lifecycle
// ----------------------------------------------------------------
onMounted(() => {
  chargerDonnees()
})
</script>

<template>
  <div>
    <h2>Éléments des tickets — Récapitulatif des coûts</h2>

    <Loading v-if="chargement" message="Chargement des éléments et des coûts…" />
    <Error   v-if="erreur"    :error="erreur" />

    <template v-if="!chargement && !erreur">

      <!-- Barre de filtres -->
      <div class="flex">
        <div>
          <label for="filtre-nom">Nom de l'élément</label>
          <input
            id="filtre-nom"
            v-model="filtreNom"
            type="text"
            placeholder="Rechercher un élément…"
          />
        </div>

        <div>
          <label for="filtre-ticket">Nom du ticket</label>
          <input
            id="filtre-ticket"
            v-model="filtreTicket"
            type="text"
            placeholder="Rechercher un ticket…"
          />
        </div>

        <button @click="chargerDonnees">↺ Actualiser</button>
      </div>

      <!-- Compteur -->
      <p>
        {{ lignesFiltrees.length }} lien(s) affiché(s)
        sur {{ lignes.length }} au total
      </p>

      <!-- Tableau récapitulatif -->
      <table>
        <thead>
          <tr>
            <th>Élément</th>
            <th>Type</th>
            <th>N° Inventaire</th>
            <th>Ticket lié</th>
            <th>Nb éléments<br>sur le ticket</th>
            <th>Coûts GLPI</th>
            <th>Coûts SQLite</th>
            <th>Total ticket</th>
            <th>Coût / élément</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="lignesFiltrees.length === 0">
            <td colspan="9">Aucun résultat.</td>
          </tr>
          <tr
            v-for="(ligne, idx) in lignesFiltrees"
            :key="`${ligne.ticketId}-${ligne.element.id}-${idx}`"
          >
            <td>{{ ligne.element.name || '—' }}</td>
            <td>{{ ligne.element._itemtype || '—' }}</td>
            <td>{{ ligne.element.otherserial || '—' }}</td>
            <td>{{ ligne.ticketNom }} <span class="badge">#{{ ligne.ticketId }}</span></td>
            <td>{{ ligne.nbItems }}</td>
            <td>{{ formatMontant(ligne.glpiCost) }}</td>
            <td>{{ formatMontant(ligne.sqliteCost) }}</td>
            <td><strong>{{ formatMontant(ligne.totalCout) }}</strong></td>
            <td>{{ formatMontant(ligne.coutParElement) }}</td>
          </tr>
        </tbody>
      </table>

    </template>
  </div>
</template>
