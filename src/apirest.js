import axios from 'axios'

// --- Configuration GLPI ---
const GLPI_BASE_URL = '/api-glpi/public/apirest.php'
const USERNAME = 'glpi'
const PASSWORD = 'glpi'
const APP_TOKEN = '0i678OvZf46Q6Z7xlDUTddlX3ujOmpz5hkQ9Mits'

// Instance Axios réutilisable
const api = axios.create({
  baseURL: GLPI_BASE_URL,
})

// Variable interne pour stocker temporairement le token de session
let sessionToken = null

/**
 * Initialise la session GLPI si elle n'existe pas
 */
async function initSession() {
  if (sessionToken) return sessionToken

  const credentialsBase64 = btoa(`${USERNAME}:${PASSWORD}`)
  const headers = {
    'Authorization': `Basic ${credentialsBase64}`
  }
  if (APP_TOKEN) {
    headers['App-Token'] = APP_TOKEN
  }

  const response = await api.get('/initSession', { headers })
  sessionToken = response.data.session_token
  return sessionToken
}

/**
 * Ferme la session GLPI et nettoie le token
 */
async function killSession() {
  if (!sessionToken) return

  const headers = { 'Session-Token': sessionToken }
  if (APP_TOKEN) {
    headers['App-Token'] = APP_TOKEN
  }

  try {
    await api.get('/killSession', { headers })
  } catch (err) {
    console.error('Erreur lors de la fermeture de session GLPI', err)
  } finally {
    sessionToken = null // Réinitialisation quoi qu'il arrive
  }
}

// Intercepteur pour injecter automatiquement les en-têtes GLPI requis à chaque requête
api.interceptors.request.use(async (config) => {
  // On évite la boucle infinie sur l'initSession lui-même
  if (config.url !== '/initSession') {
    const token = await initSession()
    config.headers['Session-Token'] = token
    if (APP_TOKEN) {
      config.headers['App-Token'] = APP_TOKEN
    }
  }
  return config
}, (error) => {
  return Promise.reject(error)
})

// Objet exporté pour vos composants Vue
export const apirest = {
  /**
   * Effectue une requête GET standard
   * @param {string} url - exemple: '/Ticket' ou '/Ticket/3/Item_Ticket'
   * @param {object} config - options axios (params, etc.)
   */
  async get(url, config = {}) {
    try {
      const response = await api.get(url, config)
      return response.data
    } catch (error) {
      throw error
    }
  },

  /**
   * Effectue une requête POST standard
   * @param {string} url - exemple: '/Ticket'
   * @param {object} payload - données à envoyer
   * @param {object} config - options axios
   */
  async post(url, payload, config = {}) {
    try {
      const response = await api.post(url, payload, config)
      return response.data
    } catch (error) {
      throw error
    }
  },

  // Vous pouvez aussi exposer manuellement le killSession si vous voulez couper la session au démontage du composant
  killSession
}