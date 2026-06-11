// src/models/KanbanSqlite.js
import { apisqlite } from '@/apisqlite.js'

export class KanbanSqlite {
  constructor(data = {}) {
    this.idStatus = data.idStatus !== undefined ? data.idStatus : null
    this.nomTechnique = data.nomTechnique || ''
    this.couleurFond = data.couleurFond || ''
    this.traductions = data.traductions || [] // Stocke le tableau de chaînes ou d'objets reliés
  }

  // =========================================================================
  // FONCTIONS STATIQUES
  // =========================================================================

  /**
   * Récupérer tous les kanbans depuis SQLite
   * @returns {Promise<KanbanSqlite[]>}
   */
  static async getAll() {
    try {
      const data = await apisqlite.get('/kanbans')
      return data.map(item => new KanbanSqlite(item))
    } catch (error) {
      console.error("Erreur lors de la récupération des kanbans", error)
      throw error
    }
  }

  /**
   * Trouver un kanban précis par son idStatus
   * @param {number|string} idStatus 
   * @returns {Promise<KanbanSqlite>}
   */
  static async getById(idStatus) {
    try {
      const data = await apisqlite.get(`/kanbans/${idStatus}`)
      return new KanbanSqlite(data)
    } catch (error) {
      console.error(`Erreur lors de la récupération du kanban ${idStatus}`, error)
      throw error
    }
  }

  // =========================================================================
  // FONCTIONS D'INSTANCE
  // =========================================================================

  /**
   * Sauvegarder le kanban (Crée s'il n'a pas d'idStatus, met à jour sinon)
   */
  async create() {
    try {
      if (this.idStatus !== null && this.idStatus !== undefined) {
        const data = await apisqlite.put(`/kanbans/${this.idStatus}`, this)
        Object.assign(this, data)
      } else {
        const data = await apisqlite.post('/kanbans', this)
        Object.assign(this, data)
      }
      return this
    } catch (error) {
      console.error("Erreur lors de la sauvegarde du kanban", error)
      throw error
    }
  }

  /**
   * Supprimer ce kanban de la base SQLite
   */
  async delete() {
    if (this.idStatus === null || this.idStatus === undefined) return
    try {
      await apisqlite.delete(`/kanbans/${this.idStatus}`)
      this.idStatus = null
    } catch (error) {
      console.error(`Erreur lors de la suppression du kanban ${this.idStatus}`, error)
      throw error
    }
  }
}