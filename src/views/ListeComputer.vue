<template>
  <div class="computers-container">
    <h2>Liste des ordinateurs</h2>
    
    <div v-if="loading">Chargement...</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    
    <table v-else>
      <thead>
        <tr>
          <th>ID</th>
          <th>Nom</th>
          <th>Numéro de série</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="computer in computers" :key="computer.id">
          <td>{{ computer.id }}</td>
          <td>{{ computer.name }}</td>
          <td>{{ computer.serial }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue';

const computers = ref([]);
const loading = ref(true);
const error = ref(null);

// On utilise maintenant le préfixe du proxy défini dans vite.config.js
const GLPI_API_BASE = '/api-glpi/public/api.php'; 

const CLIENT_ID = '767ccf350d48dcc6b5f6a4a38889858bdf5fbb58ac8fb8b7922fb0dde1c167ff';
const CLIENT_SECRET = 'ef16f0fb187bcd571d54b480cba0af9a5fa4c09cd552069e436827b9096d4031'; 

// ⚠️ Pour lire les Assets, le grant "client_credentials" n'est pas autorisé par GLPI.
// Il faut utiliser un compte utilisateur valide avec le grant "password".
const GLPI_USERNAME = 'glpi'; // À remplacer par votre identifiant utilisateur GLPI
const GLPI_PASSWORD = 'glpi'; // À remplacer par votre mot de passe utilisateur GLPI

async function getGLPIComputers() {
  try {
    loading.value = true;
    error.value = null;

    // 1. Récupération du Token OAuth2
    const params = new URLSearchParams();
    // Utilisation de "password" au lieu de "client_credentials"
    params.append('grant_type', 'password');
    params.append('username', GLPI_USERNAME);
    params.append('password', GLPI_PASSWORD);
    params.append('scope', 'api'); // Le scope 'api' est nécessaire pour /Assets/Computer
    
    const credentials = btoa(`${CLIENT_ID}:${CLIENT_SECRET}`);
    
    const tokenResponse = await fetch(`${GLPI_API_BASE}/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${credentials}`
      },
      body: params
    });

    if (!tokenResponse.ok) {
      throw new Error(`Erreur d'authentification GLPI: ${tokenResponse.status} ${tokenResponse.statusText}`);
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    console.log( 'token: ', tokenData );

    // 2. Récupérer la liste des ordinateurs
    // Correction de la route suite à votre message d'erreur : /Assets/Computer
    const computerResponse = await fetch(`${GLPI_API_BASE}/Assets/Computer`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json',
      }
    });

    if (!computerResponse.ok) {
      throw new Error(`Erreur API GLPI: ${computerResponse.status} ${computerResponse.statusText}`);
    }

    computers.value = await computerResponse.json();

  } catch (err) {
    error.value = err.message || "Une erreur inattendue s'est produite.";
    console.error("GLPI API Error:", err);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  getGLPIComputers();
});
</script>

<style scoped>
.computers-container {
  padding: 2rem;
  font-family: sans-serif;
}
table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 1rem;
}
th, td {
  border: 1px solid #ccc;
  padding: 0.5rem;
  text-align: left;
}
th {
  background-color: #f5f5f5;
}
.error {
  color: red;
  font-weight: bold;
}
</style>