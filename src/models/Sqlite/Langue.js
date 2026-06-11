// src/models/Langue.js
// Utilitaire pour gérer la langue active de l'interface Kanban via localStorage

const STORAGE_KEY = 'kanban_langue_active'
const DEFAULT_LANGUE = 'fr'

export const Langue = {
  /**
   * Lire la langue active depuis le localStorage
   * @returns {string} Code de la langue (ex: 'fr', 'mg', 'en')
   */
  get() {
    return localStorage.getItem(STORAGE_KEY) || DEFAULT_LANGUE
  },

  /**
   * Enregistrer la langue active dans le localStorage
   * @param {string} langueId Code de la langue à enregistrer
   */
  set(langueId) {
    if (!langueId) return
    localStorage.setItem(STORAGE_KEY, langueId)
  },

  /**
   * Supprimer la préférence de langue (revient au défaut)
   */
  reset() {
    localStorage.removeItem(STORAGE_KEY)
  },

  /**
   * Langue par défaut utilisée si rien n'est enregistré
   */
  get default() {
    return DEFAULT_LANGUE
  }
}