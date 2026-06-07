// src/apisqlite.js
import axios from 'axios'

// --- Configuration Spring Boot ---
// L'URL de base vers votre API locale (par exemple : http://localhost:8080/api)
const SPRING_BOOT_BASE_URL = 'http://localhost:8080/api'

// 1. Création de l'instance Axios configurée pour Spring Boot
const api = axios.create({
  baseURL: SPRING_BOOT_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
})

// 2. Objet exporté contenant toutes les méthodes CRUD prêtes à l'emploi
export const apisqlite = {
  /**
   * Récupérer des données (Ex: Récupérer tous les produits ou un produit par son ID)
   * @param {string} url - exemple: '/produits' ou '/produits/1'
   * @param {object} config - options axios (params, etc.)
   */
  async get(url, config = {}) {
    try {
      const response = await api.get(url, config)
      return response.data
    } catch (error) {
      console.error(`Erreur [GET] sur ${url} :`, error)
      throw error
    }
  },

  /**
   * Créer une nouvelle entrée (Ex: Ajouter un nouvel utilisateur ou produit)
   * @param {string} url - exemple: '/produits' ou '/users'
   * @param {object} payload - l'objet Java à insérer (ex: { nom: 'Ordinateur', prix: 899 })
   * @param {object} config - options axios
   */
  async post(url, payload, config = {}) {
    try {
      const response = await api.post(url, payload, config)
      return response.data
    } catch (error) {
      console.error(`Erreur [POST] sur ${url} :`, error)
      throw error
    }
  },

  /**
   * Modifier complètement une entrée (Mise à jour totale via l'ID)
   * @param {string} url - exemple: '/produits/1'
   * @param {object} payload - l'objet complet modifié
   * @param {object} config - options axios
   */
  async put(url, payload, config = {}) {
    try {
      const response = await api.put(url, payload, config)
      return response.data
    } catch (error) {
      console.error(`Erreur [PUT] sur ${url} :`, error)
      throw error
    }
  },

  /**
   * Modifier partiellement une entrée
   * @param {string} url - exemple: '/produits/1'
   * @param {object} payload - les propriétés uniques à changer (ex: { prix: 750 })
   */
  async patch(url, payload, config = {}) {
    try {
      const response = await api.patch(url, payload, config)
      return response.data
    } catch (error) {
      console.error(`Erreur [PATCH] sur ${url} :`, error)
      throw error
    }
  },

  /**
   * Supprimer une entrée définitivement dans SQLite
   * @param {string} url - exemple: '/produits/1' ou '/users/2'
   * @param {object} config - options axios
   */
  async delete(url, config = {}) {
    try {
      const response = await api.delete(url, config)
      return response.data
    } catch (error) {
      console.error(`Erreur [DELETE] sur ${url} :`, error)
      throw error
    }
  },

  /**
   * Méthode générique pour des configurations très avancées
   */
  async request(config = {}) {
    try {
      const response = await api(config)
      return response.data
    } catch (error) {
      throw error
    }
  }
}