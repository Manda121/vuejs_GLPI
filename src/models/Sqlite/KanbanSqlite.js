// src/models/Sqlite/KanbanSqlite.js
import { apisqlite } from '@/apisqlite.js'

export class KanbanSqlite {

  constructor(data = {}) {
    this.idStatus    = data.idStatus !== undefined ? data.idStatus : null
    this.nomTechnique = data.nomTechnique || ''
    this.couleurFond  = data.couleurFond  || '#f4f5f7'
    this.traductions  = data.traductions  || []
  }

  // ===========================================================================
  // FONCTIONS STATIQUES  (on les appelle avec KanbanSqlite.xxx())
  // ===========================================================================

  /**
   * Récupérer tous les kanbans depuis l'API
   */
  static async getAll() {
    try {
      const data = await apisqlite.get('/kanbans')
      return data.map(item => new KanbanSqlite(item))
    } catch (error) {
      console.error('Erreur lors de la récupération des kanbans', error)
      throw error
    }
  }

  /**
   * Récupérer un kanban précis par son idStatus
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

  // ===========================================================================
  // FONCTIONS D'INSTANCE  (on les appelle sur un objet : monKanban.xxx())
  // ===========================================================================

  /**
   * Créer ce kanban dans la base
   */
  async create() {
    try {
      const data = await apisqlite.post('/kanbans', this)
      Object.assign(this, data)
      return this
    } catch (error) {
      console.error('Erreur lors de la création du kanban', error)
      throw error
    }
  }

  /**
   * Mettre à jour ce kanban dans la base (couleur, nom, etc.)
   */
  async update() {
    if (this.idStatus === null || this.idStatus === undefined) return
    try {
      const data = await apisqlite.put(`/kanbans/${this.idStatus}`, this)
      Object.assign(this, data)
      return this
    } catch (error) {
      console.error(`Erreur lors de la mise à jour du kanban ${this.idStatus}`, error)
      throw error
    }
  }

  /**
   * Supprimer ce kanban de la base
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