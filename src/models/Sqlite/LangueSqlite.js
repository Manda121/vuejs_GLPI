// src/models/LangueSqlite.js
import { apisqlite } from '@/apisqlite.js'

export class LangueSqlite {
  constructor(data = {}) {
    this.id = data.id || '' // Ex: 'fr', 'mg', 'en'
    this.nomLangue = data.nomLangue || ''
  }

  // =========================================================================
  // FONCTIONS STATIQUES
  // =========================================================================

  /**
   * Récupérer toutes les langues depuis SQLite
   * @returns {Promise<LangueSqlite[]>}
   */
  static async getAll() {
    try {
      const data = await apisqlite.get('/langues')
      return data.map(item => new LangueSqlite(item))
    } catch (error) {
      console.error("Erreur lors de la récupération des langues", error)
      throw error
    }
  }

  /**
   * Trouver une langue par son code/ID
   * @param {string} id 
   * @returns {Promise<LangueSqlite>}
   */
  static async getById(id) {
    try {
      const data = await apisqlite.get(`/langues/${id}`)
      return new LangueSqlite(data)
    } catch (error) {
      console.error(`Erreur lors de la récupération de la langue ${id}`, error)
      throw error
    }
  }

  // =========================================================================
  // FONCTIONS D'INSTANCE
  // =========================================================================

  /**
   * Sauvegarder la langue (Crée ou met à jour)
   * Note : Comme l'ID est souvent défini manuellement ('fr', 'mg'), 
   * l'idéal est de vérifier si l'objet doit être mis à jour ou créé.
   * Si votre API traite le POST/PUT différemment, voici la logique standard :
   */
  async create(isNew = true) {
    try {
      if (!isNew) {
        const data = await apisqlite.put(`/langues/${this.id}`, this)
        Object.assign(this, data)
      } else {
        const data = await apisqlite.post('/langues', this)
        Object.assign(this, data)
      }
      return this
    } catch (error) {
      console.error("Erreur lors de la sauvegarde de la langue", error)
      throw error
    }
  }

  /**
   * Supprimer cette langue de la base SQLite
   */
  async delete() {
    if (!this.id) return
    try {
      await apisqlite.delete(`/langues/${this.id}`)
      this.id = ''
    } catch (error) {
      console.error(`Erreur lors de la suppression de la langue ${this.id}`, error)
      throw error
    }
  }
}