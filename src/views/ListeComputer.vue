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
import api from '@/api'; // On importe notre service API Axios tout propre

const computers = ref([]);
const loading = ref(true);
const error = ref(null);

async function getGLPIComputers() {
  try {
    loading.value = true;
    error.value = null;

    // Appel ultra simplifié grâce à Axios et à notre intercepteur !
    const response = await api.get('/Assets/Computer');
    
    // Avec Axios, les données de la réponse sont directement dans .data
    computers.value = response.data;

  } catch (err) {
    // Axios encapsule les erreurs HTTP de manière précise
    error.value = err.response?.data?.message || err.message || "Une erreur s'est produite.";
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