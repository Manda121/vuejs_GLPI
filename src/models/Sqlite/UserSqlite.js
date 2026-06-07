// src/models/UserSqlite.js
import { apisqlite } from '@/apisqlite.js'

export class UserSqlite {
  constructor(data = {}) {
    this.id = data.id || null
    this.nom = data.nom || ''
    this.prenom = data.prenom || ''
    this.password = data.password || ''
    this.email = data.email || ''
    this.telephone = data.telephone || ''
  }

  // =========================================================================
  // FONCTIONS STATIQUES (Pour agir sur plusieurs utilisateurs à la fois)
  // =========================================================================

  /**
   * Récupérer tous les utilisateurs depuis SQLite
   * @returns {Promise<UserSqlite[]>} Un tableau d'instances de UserSqlite
   */
  static async getAll() {
    try {
      const data = await apisqlite.get('/users')
      // On transforme le tableau JSON brut en tableau d'objets UserSqlite
      return data.map(item => new UserSqlite(item))
    } catch (error) {
      console.error("Erreur lors de la récupération des utilisateurs", error)
      throw error
    }
  }

  /**
   * Trouver un utilisateur précis par son ID
   * @param {number|string} id 
   * @returns {Promise<UserSqlite>}
   */
  static async getById(id) {
    try {
      const data = await apisqlite.get(`/users/${id}`)
      return new UserSqlite(data)
    } catch (error) {
      console.error(`Erreur lors de la récupération de l'utilisateur ${id}`, error)
      throw error
    }
  }

  // =========================================================================
  // FONCTIONS D'INSTANCE (Pour agir sur l'utilisateur lui-même)
  // =========================================================================

  /**
   * Sauvegarder l'utilisateur (Crée s'il n'a pas d'ID, met à jour s'il en a un)
   */
  async create() {
    try {
      if (this.id) {
        // Envoi en PUT si l'utilisateur existe déjà
        const data = await apisqlite.put(`/users/${this.id}`, this)
        Object.assign(this, data) // Met à jour l'objet actuel avec les données du serveur
      } else {
        // Envoi en POST pour une création
        const data = await apisqlite.post('/users', this)
        Object.assign(this, data) // Récupère notamment l'ID généré par SQLite
      }
      return this
    } catch (error) {
      console.error("Erreur lors de la sauvegarde de l'utilisateur", error)
      throw error
    }
  }

  /**
   * Supprimer cet utilisateur de la base SQLite
   */
  async delete() {
    if (!this.id) return
    try {
      await apisqlite.delete(`/users/${this.id}`)
      this.id = null // On réinitialise l'ID puisque le record n'existe plus
    } catch (error) {
      console.error(`Erreur lors de la suppression de l'utilisateur ${this.id}`, error)
      throw error
    }
  }
}