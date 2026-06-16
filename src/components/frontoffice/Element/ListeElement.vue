@ -1,151 +0,0 @@
<script setup>
import { ref, computed, onMounted } from 'vue';
import { Global } from '@/models/Assets/Global';
import Loading from '@/components/inc/Loading.vue';
import Error from '@/components/inc/Error.vue';

const loading = ref(false);
const error = ref(null);
const elements_total = ref([]);
const elements = ref([]);


// --- Filtres ---
const filters = ref({
  name: '',
  status: '',
  type: '',
  serial: '',
});

const activeFilters = ref({ ...filters.value });

// Types disponibles déduits dynamiquement depuis la liste
const availableTypes = computed(() => {
  const types = [...new Set(elements.value.map(el => el._itemtype).filter(Boolean))];
  return types.sort();
});

// Liste filtrée déclenchée uniquement au clic sur "Rechercher"
const filteredElements = computed(() => {
  return elements.value.filter(el => {
    const name   = activeFilters.value.name.trim().toLowerCase();
    const status = activeFilters.value.status.trim().toLowerCase();
    const type   = activeFilters.value.type;
    const serial = activeFilters.value.serial.trim().toLowerCase();

    return (
      (!name   || (el.name        || '').toLowerCase().includes(name))       &&
      (!status || (el.getStatusName() || '').toLowerCase().includes(status)) &&
      (!type   || el._itemtype === type)                                      &&
      (!serial || (el.otherserial || '').toLowerCase().includes(serial))
    );
  });
});

function search() {
  activeFilters.value = { ...filters.value };
}

function resetFilters() {
  filters.value = { name: '', status: '', type: '', serial: '' };
  activeFilters.value = { ...filters.value };
}

async function getElements() {
  loading.value = true;
  error.value = null;
  try {
    elements_total.value = await Global.getAll();
    elements.value = elements_total.value.filter(el => !el.is_template);
  } catch (e) {
    error.value = e;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  getElements();
});
</script>

<template>
  <div>
    <h3>Éléments</h3>

    <Loading v-if="loading" message="Chargement en cours..." />
    <Error v-if="error" :error="error" />

    <template v-if="!loading && !error">

      <!-- Barre de recherche multicritère -->
      <div class="flex">
        <div>
          <label for="f-name">Nom</label>
          <input id="f-name" v-model="filters.name" type="text" placeholder="Rechercher par nom…" @keyup.enter="search" />
        </div>

        <div>
          <label for="f-status">Statut</label>
          <input id="f-status" v-model="filters.status" type="text" placeholder="ex : En production" @keyup.enter="search" />
        </div>

        <div>
          <label for="f-type">Type</label>
          <select id="f-type" v-model="filters.type">
            <option value="">Tous les types</option>
            <option v-for="t in availableTypes" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>

        <div>
          <label for="f-serial">N° inventaire</label>
          <input id="f-serial" v-model="filters.serial" type="text" placeholder="ex : INV-2024-" @keyup.enter="search" />
        </div>

        <button @click="search">Rechercher</button>
        <button @click="resetFilters">Réinitialiser</button>
      </div>

      <!-- Compteur de résultats -->
      <p>
        {{ filteredElements.length }} résultat{{ filteredElements.length > 1 ? 's' : '' }}
        sur {{ elements.length }} éléments
      </p>
      
      <!-- Tableau -->
      <table>
        <thead>
          <tr>
            <th>Nom</th>
            <th>Statut</th>
            <th>Type</th>
            <th>N° inventaire</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="filteredElements.length === 0">
            <td colspan="4">Aucun élément ne correspond aux filtres.</td>
          </tr>
          <tr v-for="element in filteredElements" :key="element.id">
            <td>{{ element.name }}</td>
            <td>{{ element.getStatusName() }}</td>
            <td>{{ element._itemtype }}</td>
            <td>{{ element.otherserial || '—' }}</td>
          </tr>
        </tbody>
      </table>

    </template>
  </div>
</template>

<style scoped>
.flex {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}
</style>