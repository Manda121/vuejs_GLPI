// src/models/TraductionSqlite.js
import { apisqlite } from '@/apisqlite.js'

export class TraductionSqlite {
  constructor(data = {}) {
    // Structure de l'ID composite selon votre JSON : { kanbanId, langueId }
    this.id = data.id || { kanbanId: 0, langueId: '' }
    this.nomTraduit = data.nomTraduit || ''
    
    // Objets optionnels embarqués (si renvoyés par l'API)
    this.kanban = data.kanban || null
    this.langue = data.langue || null
  }

  // =========================================================================
  // FONCTIONS STATIQUES
  // =========================================================================

  /**
   * Récupérer toutes les traductions depuis SQLite
   * @returns {Promise<TraductionSqlite[]>}
   */
  static async getAll() {
    try {
      const data = await apisqlite.get('/traductions')
      return data.map(item => new TraductionSqlite(item))
    } catch (error) {
      console.error("Erreur lors de la récupération des traductions", error)
      throw error
    }
  }

  /**
   * Trouver une traduction précise par son ID composite
   * @param {number} kanbanId 
   * @param {string} langueId 
   * @returns {Promise<TraductionSqlite>}
   */
  static async getById(kanbanId, langueId) {
    try {
      // Ajustez le format d'URL selon la façon dont votre API gère les clés composites 
      // (Exemple classique : /traductions/kanban/1/langue/fr ou via query params)
      const data = await apisqlite.get(`/traductions/${kanbanId}/${langueId}`)
      return new TraductionSqlite(data)
    } catch (error) {
      console.error(`Erreur lors de la récupération de la traduction [Kanban: ${kanbanId}, Langue: ${langueId}]`, error)
      throw error
    }
  }

  // =========================================================================
  // FONCTIONS D'INSTANCE
  // =========================================================================

  /**
   * Sauvegarder la traduction
   * @param {boolean} isNew Indique s'il s'agit d'une création ou d'une mise à jour
   */
  async create(isNew = true) {
    try {
      if (!isNew) {
        const data = await apisqlite.put(`/traductions/${this.id.kanbanId}/${this.id.langueId}`, this)
        Object.assign(this, data)
      } else {
        const data = await apisqlite.post('/traductions', this)
        Object.assign(this, data)
      }
      return this
    } catch (error) {
      console.error("Erreur lors de la sauvegarde de la traduction", error)
      throw error
    }
  }

  /**
   * Supprimer cette traduction de la base SQLite
   */
  async delete() {
    if (!this.id.kanbanId || !this.id.langueId) return
    try {
      await apisqlite.delete(`/traductions/${this.id.kanbanId}/${this.id.langueId}`)
    } catch (error) {
      console.error(`Erreur lors de la suppression de la traduction`, error)
      throw error
    }
  }
}