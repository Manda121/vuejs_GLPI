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

// Variables internes pour gérer la session et éviter les requêtes en boucle
let sessionToken = null
let sessionPromise = null

/**
 * Initialise la session GLPI de manière sécurisée contre les appels concurrents
 */
function initSession() {
  if (sessionToken) {
    return Promise.resolve(sessionToken)
  }

  if (sessionPromise) {
    return sessionPromise
  }

  const credentialsBase64 = btoa(`${USERNAME}:${PASSWORD}`)
  const headers = {
    'Authorization': `Basic ${credentialsBase64}`
  }
  if (APP_TOKEN) {
    headers['App-Token'] = APP_TOKEN
  }

  sessionPromise = api.get('/initSession', { headers })
    .then(response => {
      sessionToken = response.data.session_token
      return sessionToken
    })
    .catch(err => {
      sessionPromise = null
      throw err
    })

  return sessionPromise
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
    sessionToken = null
    sessionPromise = null
  }
}

// Intercepteur pour injecter automatiquement les en-têtes GLPI requis à chaque requête
api.interceptors.request.use(async (config) => {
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
   * Effectue une requête POST standard (Création)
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

  /**
   * Effectue une requête PUT standard (Mise à jour complète)
   * @param {string} url - exemple: '/Ticket/42'
   * @param {object} payload - données à modifier
   * @param {object} config - options axios
   */
  async put(url, payload, config = {}) {
    try {
      const response = await api.put(url, payload, config)
      return response.data
    } catch (error) {
      throw error
    }
  },

  /**
   * Effectue une requête PATCH standard (Mise à jour partielle)
   * @param {string} url - exemple: '/Ticket/42'
   * @param {object} payload - portions de données à modifier
   * @param {object} config - options axios
   */
  async patch(url, payload, config = {}) {
    try {
      const response = await api.patch(url, payload, config)
      return response.data
    } catch (error) {
      throw error
    }
  },

  /**
   * Effectue une requête DELETE standard (Suppression)
   * @param {string} url - exemple: '/Ticket/42'
   * @param {object} config - options axios (params, headers, etc.)
   */
  async delete(url, config = {}) {
    try {
      const response = await api.delete(url, config)
      return response.data
    } catch (error) {
      throw error
    }
  },

  /**
   * Méthode générique (Utile pour des configurations très spécifiques ou d'autres verbes HTTP)
   * @param {object} config - Configuration complète Axios (method, url, data, etc.)
   */
  async request(config = {}) {
    try {
      const response = await api(config)
      return response.data
    } catch (error) {
      throw error
    }
  },

  // Expose le killSession pour couper la session si nécessaire au démontage d'un composant
  killSession
}