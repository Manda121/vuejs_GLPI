// src/models/Sqlite/LangueSqlite.js
import { apisqlite } from '@/apisqlite.js'

// La clé qu'on utilise pour sauvegarder la langue dans le localStorage
const CLE_LOCALSTORAGE = 'langueActive'

export class LangueSqlite {

  constructor(data = {}) {
    this.id        = data.id        || ''   // Ex: 'fr', 'mg', 'en'
    this.nomLangue = data.nomLangue || ''
  }

  // ===========================================================================
  // FONCTIONS STATIQUES  (on les appelle avec LangueSqlite.xxx())
  // ===========================================================================

  /**
   * Récupérer toutes les langues depuis l'API
   */
  static async getAll() {
    try {
      const data = await apisqlite.get('/langues')
      return data.map(item => new LangueSqlite(item))
    } catch (error) {
      console.error('Erreur lors de la récupération des langues', error)
      throw error
    }
  }

  /**
   * Récupérer une langue précise par son code (ex: 'fr')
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

  /**
   * Lire la langue active depuis le localStorage
   * Si rien n'est enregistré, on retourne 'fr' par défaut
   */
  static lireLangueActive() {
    return localStorage.getItem(CLE_LOCALSTORAGE) || 'fr'
  }

  /**
   * Sauvegarder la langue active dans le localStorage
   * @param {string} langueId  Ex: 'fr', 'mg', 'en'
   */
  static sauvegarderLangueActive(langueId) {
    localStorage.setItem(CLE_LOCALSTORAGE, langueId)
  }

  // ===========================================================================
  // FONCTIONS D'INSTANCE  (on les appelle sur un objet : maLangue.xxx())
  // ===========================================================================

  /**
   * Créer cette langue dans la base
   */
  async create() {
    try {
      const data = await apisqlite.post('/langues', this)
      Object.assign(this, data)
      return this
    } catch (error) {
      console.error('Erreur lors de la création de la langue', error)
      throw error
    }
  }

  /**
   * Mettre à jour cette langue dans la base
   */
  async update() {
    if (!this.id) return
    try {
      const data = await apisqlite.put(`/langues/${this.id}`, this)
      Object.assign(this, data)
      return this
    } catch (error) {
      console.error(`Erreur lors de la mise à jour de la langue ${this.id}`, error)
      throw error
    }
  }

  /**
   * Supprimer cette langue de la base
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