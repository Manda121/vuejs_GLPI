<script setup>
import { ref, computed, watch } from 'vue';

const props = defineProps({
	products: {
		type: Array,
		default: () => []
	},
	mouvementsParProduit: {
		type: Map,
		default: () => new Map()
	},
	loading: {
		type: Boolean,
		default: false
	},
	error: {
		type: String,
		default: null
	}
});

const emit = defineEmits(['refresh']);

const selectedProductId = ref('');
const filterMin = ref('');
const filterMax = ref('');

const mouvementsSelectionnes = computed(() => {
	const productId = String(selectedProductId.value || '');
	return props.mouvementsParProduit?.get(productId) || [];
});

const mouvementsFiltres = computed(() => {
	const min = filterMin.value;
	const max = filterMax.value;

	return mouvementsSelectionnes.value.filter((mvt) => {
		if (!mvt?.date_add) return false;
		const dateKey = mvt.date_add.split(' ')[0];
		if (!dateKey) return false;
		if (min && dateKey < min) return false;
		if (max && dateKey > max) return false;
		return true;
	});
});

const evolutionJournaliere = computed(() => {
	const map = new Map();

	for (const mvt of mouvementsFiltres.value) {
		if (!mvt?.date_add) continue;
		const dateKey = mvt.date_add.split(' ')[0];
		if (!dateKey) continue;

		const qty = parseInt(mvt.physical_quantity || 0, 10);
		const sign = parseInt(mvt.sign || 1, 10);
		const entree = sign === 1 ? qty : 0;
		const sortie = sign === -1 ? qty : 0;

		if (!map.has(dateKey)) {
			map.set(dateKey, {
				date: dateKey,
				entrees: 0,
				sorties: 0,
				variation: 0
			});
		}

		const row = map.get(dateKey);
		row.entrees += entree;
		row.sorties += sortie;
		row.variation += sign * qty;
	}

	return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
});

const warningMessage = computed(() => {
	if (props.loading || props.error) return null;
	if (!selectedProductId.value) return 'Veuillez choisir un produit.';
	if (mouvementsSelectionnes.value.length === 0) return 'Aucun mouvement de stock pour ce produit.';
	if (mouvementsFiltres.value.length === 0) return 'Aucun mouvement dans la periode selectionnee.';
	return null;
});

const refresh = () => {
	emit('refresh');
};

watch(
	() => props.products,
	(list) => {
		if (!selectedProductId.value && list?.length) {
			selectedProductId.value = String(list[0].id);
		}
	},
	{ immediate: true }
);
</script>

<template>
	<div class="evolution-container">
		<div class="entete">
			<h2>Evolution du stock journalier</h2>
			<button type="button" class="btn-rafraichir" @click="refresh" :disabled="loading">
				Actualiser
			</button>
		</div>

		<div class="filtre-produit">
			<label for="produit">Produit :</label>
			<select id="produit" v-model="selectedProductId" :disabled="loading || !products.length">
				<option value="" disabled>Choisir un produit</option>
				<option v-for="prod in products" :key="prod.id" :value="prod.id">
					{{ prod.name }} (#{{ prod.id }})
				</option>
			</select>
		</div>

		<div class="filtre-groupes-dates">
			<div class="filtre-groupe">
				<label>Date Min :</label>
				<input type="date" v-model="filterMin" />
			</div>
			<div class="filtre-groupe">
				<label>Date Max :</label>
				<input type="date" v-model="filterMax" />
			</div>
		</div>

		<div v-if="loading" class="info-etat">Chargement...</div>
		<div v-if="error" class="error-msg">{{ error }}</div>
		<div v-if="warningMessage" class="warning-msg">{{ warningMessage }}</div>

		<table v-if="!loading && !error && evolutionJournaliere.length">
			<thead>
				<tr>
					<th>Date</th>
					<th>Entrees</th>
					<th>Sorties</th>
					<th>Variation nette</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="row in evolutionJournaliere" :key="row.date">
					<td>{{ row.date }}</td>
					<td>+{{ row.entrees }}</td>
					<td>-{{ row.sorties }}</td>
					<td>
						<span :class="row.variation >= 0 ? 'badge-entree' : 'badge-sortie'">
							{{ row.variation >= 0 ? '+' : '' }}{{ row.variation }}
						</span>
					</td>
				</tr>
			</tbody>
		</table>
	</div>
</template>
