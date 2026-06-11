// src/models/Sqlite/TraductionSqlite.js
import { apisqlite } from '@/apisqlite.js'

export class TraductionSqlite {

  constructor(data = {}) {
    // L'ID est composé de deux parties : l'ID du kanban et l'ID de la langue
    this.id = data.id || { kanbanId: 0, langueId: '' }
    this.nomTraduit = data.nomTraduit || ''

    // Objets liés (renvoyés par l'API si disponibles)
    this.kanban = data.kanban || null
    this.langue = data.langue || null
  }

  // ===========================================================================
  // FONCTIONS STATIQUES  (on les appelle avec TraductionSqlite.xxx())
  // ===========================================================================

  /**
   * Récupérer toutes les traductions depuis l'API
   */
  static async getAll() {
    try {
      const data = await apisqlite.get('/traductions')
      return data.map(item => new TraductionSqlite(item))
    } catch (error) {
      console.error('Erreur lors de la récupération des traductions', error)
      throw error
    }
  }

  /**
   * Récupérer une traduction précise par kanbanId et langueId
   * @param {number} kanbanId   Ex: 1, 2, 3
   * @param {string} langueId   Ex: 'fr', 'mg', 'en'
   */
  static async getById(kanbanId, langueId) {
    try {
      const data = await apisqlite.get(`/traductions/${kanbanId}/${langueId}`)
      return new TraductionSqlite(data)
    } catch (error) {
      console.error(`Erreur lors de la récupération de la traduction [Kanban: ${kanbanId}, Langue: ${langueId}]`, error)
      throw error
    }
  }

  /**
   * Chercher dans une liste de traductions le texte pour un kanban et une langue donnés
   * Pratique pour éviter de relancer l'API à chaque fois
   * @param {TraductionSqlite[]} listeTraductions  La liste complète déjà chargée
   * @param {number} kanbanId
   * @param {string} langueId
   * @returns {string}  Le texte traduit, ou un texte par défaut si introuvable
   */
  static trouverTexte(listeTraductions, kanbanId, langueId) {
    const trad = listeTraductions.find(
      t => t.id.kanbanId === kanbanId && t.id.langueId === langueId
    )
    return trad ? trad.nomTraduit : `Statut ${kanbanId}`
  }

  // ===========================================================================
  // FONCTIONS D'INSTANCE  (on les appelle sur un objet : maTraduction.xxx())
  // ===========================================================================

  /**
   * Créer cette traduction dans la base
   */
  async create() {
    try {
      const data = await apisqlite.post('/traductions', this)
      Object.assign(this, data)
      return this
    } catch (error) {
      console.error('Erreur lors de la création de la traduction', error)
      throw error
    }
  }

  /**
   * Mettre à jour cette traduction dans la base
   */
  async update() {
    if (!this.id.kanbanId || !this.id.langueId) return
    try {
      const data = await apisqlite.put(`/traductions/${this.id.kanbanId}/${this.id.langueId}`, this)
      Object.assign(this, data)
      return this
    } catch (error) {
      console.error('Erreur lors de la mise à jour de la traduction', error)
      throw error
    }
  }

  /**
   * Supprimer cette traduction de la base
   */
  async delete() {
    if (!this.id.kanbanId || !this.id.langueId) return
    try {
      await apisqlite.delete(`/traductions/${this.id.kanbanId}/${this.id.langueId}`)
    } catch (error) {
      console.error('Erreur lors de la suppression de la traduction', error)
      throw error
    }
  }
}