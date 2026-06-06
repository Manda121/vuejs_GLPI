<template>
  
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'

// --- Configuration GLPI ---
const GLPI_BASE_URL = '/api-glpi/public/apirest.php' // À adapter avec votre URL
const USERNAME = 'glpi' // Mettez votre login GLPI ici
const PASSWORD = 'glpi'       // Mettez votre mot de passe GLPI ici

// Si vous avez activé/exigé le App-Token dans la configuration générale de l'API GLPI, mettez-le ici.
const APP_TOKEN = '0i678OvZf46Q6Z7xlDUTddlX3ujOmpz5hkQ9Mits' 

// --- États Réactifs ---
const tickets = ref([])
const loading = ref(true)
const error = ref(null)

// --- Fonctions utiles ---
const formatStatus = (statusId) => {
  const statuts = {
    1: 'Nouveau',
    2: 'En cours (assigné)',
    3: 'En cours (planifié)',
    4: 'En attente',
    5: 'Résolu',
    6: 'Clos'
  }
  return statuts[statusId] || `Statut ${statusId}`
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// --- Appel API ---
const fetchTickets = async () => {
  try {
    loading.value = true
    error.value = null

    // Étape 1 : Encodage des identifiants en Base64 pour l'authentification Basic
    // btoa() convertit une chaîne "login:password" en format requis par la norme HTTP Basic
    const credentialsBase64 = btoa(`${USERNAME}:${PASSWORD}`)

    const headers = {
      'Authorization': `Basic ${credentialsBase64}`
    }
    
    if (APP_TOKEN) {
      headers['App-Token'] = APP_TOKEN
    }

    // Étape 2 : Initialisation de la session GLPI avec les identifiants
    const sessionResponse = await axios.get(`${GLPI_BASE_URL}/initSession`, { headers })
    const sessionToken = sessionResponse.data.session_token

    // Étape 3 : Récupération des tickets avec le Session-Token obtenu
    const ticketsResponse = await axios.get(`${GLPI_BASE_URL}/Ticket/3/Item_Ticket`, {
      headers: {
        'Session-Token': sessionToken,
        ...(APP_TOKEN && { 'App-Token': APP_TOKEN })
      }
    })

    tickets.value = Array.isArray(ticketsResponse.data) ? ticketsResponse.data : []
    console.log('Tickets récupérés:', tickets.value);

    // Étape 4 : Fermer proprement la session GLPI
    await axios.get(`${GLPI_BASE_URL}/killSession`, {
      headers: { 'Session-Token': sessionToken, ...(APP_TOKEN && { 'App-Token': APP_TOKEN }) }
    })

  } catch (err) {
    console.error('Erreur GLPI API:', err)
    error.value = "Impossible de se connecter à GLPI. Vérifiez vos identifiants ou l'URL de l'API."
  } finally {
    loading.value = false
  }
}

// Charger les données au montage du composant
onMounted(() => {
  fetchTickets()
})
</script>

<style scoped>
/* Le style reste identique au précédent */
.tickets-container {
  padding: 20px;
  font-family: sans-serif;
}
.tickets-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 15px;
}
.tickets-table th, .tickets-table td {
  border: 1px solid #ddd;
  padding: 10px;
  text-align: left;
}
.tickets-table th {
  background-color: #f4f5f7;
  color: #333;
}
.tickets-table tr:nth-child(even) {
  background-color: #f9f9f9;
}
.loading {
  color: #666;
  font-style: italic;
}
.error-message {
  color: #d9534f;
  background-color: #f2dede;
  padding: 10px;
  border-radius: 4px;
}
.no-data {
  text-align: center;
  color: #999;
}
</style>