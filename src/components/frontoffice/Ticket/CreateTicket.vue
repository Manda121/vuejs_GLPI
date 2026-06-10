
<script setup>
import { ref, reactive, onMounted, computed, watch } from 'vue';
import Ticket from '../../../models/Assistances/Ticket.js';
import Item_Ticket from '../../../models/Assistances/Item_Ticket.js';

const props = defineProps({
  modelValue: { type: Boolean, default: false }
});
const emit = defineEmits(['update:modelValue']);

const ticket_create = computed({
  get() {
    return props.modelValue;
  },
  set(val) {
    emit('update:modelValue', val);
  }
});

const isPopup = computed(() => typeof props.modelValue === 'boolean');

watch(() => props.modelValue, (v) => {
  console.log('CreateTicket modelValue changed:', v);
});

// Données du ticket
const ticketData = reactive({
  name: '',
  content: '',
  type: 1, // Incident
  status: 1, // Nouveau
  priority: 3, // Moyenne
  items: []
});

const materialTypes = ref({});
const selectedItemType = ref('');
const availableItems = ref([]);
const selectedItemToAdd = ref('');
const isSubmitting = ref(false);
const successMessage = ref('');
const errorMessage = ref('');

// Charger la liste des types de matériels
const loadMaterialTypes = async () => {
  try {
    materialTypes.value = {
      Computer: 'Ordinateur',
      Monitor: 'Moniteur',
      Software: 'Logiciel',
      NetworkEquipment: 'Matériel réseau',
      Peripheral: 'Périphérique',
      Printer: 'Imprimante'
      // Ajoutez ou masquez ici les types selon vos besoins
    };
  } catch (err) {
    console.error("Erreur lors de la récupération des types de matériels:", err);
  }
};

// Charger la liste des éléments lors de la modification de sélection de type
const loadAvailableItems = async () => {
  if (!selectedItemType.value) return;
  try {
    availableItems.value = [];
    selectedItemToAdd.value = '';
    const response = await Item_Ticket.getElementsWithTickets(selectedItemType.value);
    // Gestion en fonction de la structure GLPI, on assume ici que c'est un tableau
    availableItems.value = Array.isArray(response) ? response : (response.data || []);
  } catch (err) {
    console.error("Erreur lors de la récupération des éléments:", err);
  }
};

// Charge les types d'éléments au démarrage du composant
onMounted(() => {
  loadMaterialTypes();
});

// Ajouter un élément sélectionné
const addItemToTicket = () => {
  if (!selectedItemType.value || !selectedItemToAdd.value) return;

  const alreadyExists = ticketData.items.find(
    i => i.itemtype === selectedItemType.value && i.items_id === selectedItemToAdd.value
  );

  if (!alreadyExists) {
    const selectedItemData = availableItems.value.find(i => i.id === selectedItemToAdd.value);
    ticketData.items.push({
      itemtype: selectedItemType.value,
      items_id: selectedItemToAdd.value,
      name: selectedItemData?.name || `ID: ${selectedItemToAdd.value}`,
      typeLabel: materialTypes.value[selectedItemType.value] || selectedItemType.value
    });
  }
  selectedItemToAdd.value = '';
};

// Retirer un élément sélectionné
const removeItem = (index) => {
  ticketData.items.splice(index, 1);
};

// Soumettre le formulaire
const submitTicket = async () => {
  isSubmitting.value = true;
  successMessage.value = '';
  errorMessage.value = '';

  try {
    const newTicket = new Ticket(ticketData);
    const result = await newTicket.create();

    successMessage.value = `Le ticket a été créé avec succès.`;

    // Réinitialiser le formulaire
    ticketData.name = '';
    ticketData.content = '';
    ticketData.type = 1;
    ticketData.status = 1;
    ticketData.priority = 3;
    ticketData.items = [];

    selectedItemType.value = '';
    selectedItemToAdd.value = '';
    availableItems.value = [];

  } catch (error) {
    console.error("Erreur de création du ticket:", error);
    errorMessage.value = "Une erreur est survenue lors de la création du ticket.";
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <div class="create-ticket-container">
    <button v-if="ticket_create" @click="ticket_create = false">X</button>
    <h2>Créer un nouveau Ticket</h2>

    <form @submit.prevent="submitTicket" class="ticket-form">
      <!-- Titre -->
      <div class="form-group">
        <label for="name">Titre :</label>
        <input type="text" id="name" v-model="ticketData.name" required />
      </div>

      <!-- Type -->
      <div class="form-group">
        <label for="type">Type :</label>
        <select id="type" v-model="ticketData.type">
          <option :value="1">Incident</option>
          <option :value="2">Demande</option>
        </select>
      </div>

      <!-- Status -->
      <div class="form-group">
        <label for="status">Statut :</label>
        <select id="status" v-model="ticketData.status">
          <option :value="1">Nouveau</option>
          <option :value="2">En cours (Attribué)</option>
          <option :value="3">En cours (Planifié)</option>
          <option :value="4">En attente</option>
          <option :value="5">Résolu</option>
          <option :value="6">Clos</option>
        </select>
      </div>

      <!-- Priorité -->
      <div class="form-group">
        <label for="priority">Priorité :</label>
        <select id="priority" v-model="ticketData.priority">
          <option :value="1">Très basse</option>
          <option :value="2">Basse</option>
          <option :value="3">Moyenne</option>
          <option :value="4">Haute</option>
          <option :value="5">Très haute</option>
        </select>
      </div>

      <!-- Description -->
      <div class="form-group">
        <label for="content">Description :</label>
        <textarea id="content" v-model="ticketData.content" rows="5" required></textarea>
      </div>

      <hr />

      <!-- Section Sélection d'éléments -->
      <div class="form-group">
        <h3>Associer des éléments</h3>

        <label for="itemtype">Type de matériel :</label>
        <select id="itemtype" v-model="selectedItemType" @change="loadAvailableItems">
          <option value="" disabled>Sélectionner un type</option>
          <option v-for="(label, key) in materialTypes" :key="key" :value="key">
            {{ label }}
          </option>
        </select>

        <div class="items-selection" v-if="selectedItemType && availableItems.length > 0">
          <label for="item-to-add">Élément à associer :</label>
          <br />
          <select id="item-to-add" v-model="selectedItemToAdd"
            style="width: 70%; display: inline-block; margin-right: 10px;">
            <option value="" disabled>Sélectionner un élément</option>
            <option v-for="item in availableItems" :key="item.id" :value="item.id">
              {{ item.name || `ID: ${item.id}` }}
            </option>
          </select>
          <button type="button" @click="addItemToTicket" class="submit-btn" style="margin-top: 0; padding: 10px;"
            :disabled="!selectedItemToAdd">
            Ajouter
          </button>
        </div>
        <div v-else-if="selectedItemType">
          <p>Aucun élément disponible trouvé pour ce type de matériel.</p>
        </div>

        <div v-if="ticketData.items.length > 0" class="selected-items">
          <h4>Éléments sélectionnés :</h4>
          <ul>
            <li v-for="(item, index) in ticketData.items" :key="item.itemtype + '-' + item.items_id">
              {{ item.typeLabel || item.itemtype }} - {{ item.name || `ID: ${item.items_id}` }}
              <button type="button" @click="removeItem(index)"
                style="margin-left: 10px; color: red; cursor: pointer; border: none; background: none; font-weight: bold;">X</button>
            </li>
          </ul>
        </div>
      </div>

      <button type="submit" :disabled="isSubmitting" class="submit-btn">
        {{ isSubmitting ? 'Création en cours...' : 'Créer le ticket' }}
      </button>

      <p v-if="successMessage" class="success-message">{{ successMessage }}</p>
      <p v-if="errorMessage" class="error-message">{{ errorMessage }}</p>
    </form>
  </div>
</template>

<style scoped>
.create-ticket-container {
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
  border: 1px solid #eaeaea;
  border-radius: 8px;
  background-color: #fcfcfc;
  font-family: Arial, sans-serif;
}

.ticket-form {
  display: flex;
  flex-direction: column;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}

.form-group input[type="text"],
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-sizing: border-box;
}

.items-selection {
  margin-top: 10px;
}

.available-items-list {
  list-style-type: none;
  padding: 10px;
  max-height: 200px;
  overflow-y: auto;
  border: 1px solid #ddd;
  background: #fff;
  border-radius: 4px;
}

.available-items-list li {
  margin-bottom: 8px;
}

.selected-items {
  margin-top: 10px;
  padding: 10px;
  background-color: #e9f7ef;
  border-left: 4px solid #28a745;
}

.submit-btn {
  padding: 12px 15px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
  margin-top: 20px;
}

.submit-btn:hover {
  background-color: #0056b3;
}

.submit-btn:disabled {
  background-color: #a0c4e8;
  cursor: not-allowed;
}

.success-message {
  color: #155724;
  background-color: #d4edda;
  padding: 10px;
  border-radius: 4px;
  margin-top: 15px;
}

.error-message {
  color: #721c24;
  background-color: #f8d7da;
  padding: 10px;
  border-radius: 4px;
  margin-top: 15px;
}
</style>
