<script setup>
import { XMLParser } from 'fast-xml-parser';
import { ref, watch } from 'vue';
import axios from 'axios';
import Loading from '../inc/Loading.vue';
import Error from '../inc/Error.vue';
import Warning from '../inc/Warning.vue';

const runSignal = defineModel('runSignal');
const props = defineProps({
	showButton: { type: Boolean, default: false }
});
const emit = defineEmits(['done']);

const loading = ref(null);
const error = ref(null);
const warning = ref(null);

const parser = new XMLParser({});

const api = axios.create({
	baseURL: '/api',
	headers: {
		'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':')
	}
});

const isRunning = ref(false);

const normalizeToArray = (node) => Array.isArray(node) ? node : node ? [node] : [];

const deleteResourceList = async (resourceName, items, label) => {
	for (let i = 0; i < items.length; i++) {
		const id = items[i]?.id;
		if (!id) continue;
		loading.value = `Suppression ${label} ${id}...`;
		error.value = null;
		try {
			await api.delete(`/${resourceName}/${id}`, { params: { display: 'full' } });
		} catch (errDelete) {
			error.value = `Erreur lors de la suppression ${label} ${id}. cause: ${errDelete}`;
		}
	}
};

const DeleteTaxe = async () => {
	loading.value = 'suppression en cours...';
	warning.value = null;
	error.value = null;

	try {
		const rulesResponse = await api.get('/tax_rules', { params: { display: 'full' } });
		const rulesData = parser.parse(rulesResponse.data)?.prestashop?.tax_rules?.tax_rule;
		const rules = normalizeToArray(rulesData);
		if (rules.length > 0) {
			await deleteResourceList('tax_rules', rules, 'tax_rule');
		}

		const groupsResponse = await api.get('/tax_rule_groups', { params: { display: 'full' } });
		const groupsData = parser.parse(groupsResponse.data)?.prestashop?.tax_rule_groups?.tax_rule_group;
		const groups = normalizeToArray(groupsData);
		if (groups.length > 0) {
			await deleteResourceList('tax_rule_groups', groups, 'tax_rule_group');
		}

		const taxesResponse = await api.get('/taxes', { params: { display: 'full' } });
		const taxesData = parser.parse(taxesResponse.data)?.prestashop?.taxes?.tax;
		const taxes = normalizeToArray(taxesData);
		if (taxes.length === 0) {
			warning.value = 'Aucune taxe trouvee.';
			return;
		}
		await deleteResourceList('taxes', taxes, 'taxe');
	} catch (err) {
		error.value = 'Erreur lors de la recuperation ou du traitement des taxes. ' + err;
		console.error('Details:', err);
	} finally {
		loading.value = false;
	}
};

watch(runSignal, async (newValue, oldValue) => {
	if (newValue === oldValue) return;
	if (!newValue) return;
	if (isRunning.value) return;

	isRunning.value = true;
	try {
		await DeleteTaxe();
	} finally {
		isRunning.value = false;
		emit('done');
	}
});
</script>

<template>
	<div>
		<h2>Taxe</h2>
		<button v-if="props.showButton" @click="DeleteTaxe">delete</button>
		<Loading v-if="loading" message="Chargement des taxes..." />
		<Error :error="error" v-if="error" />
		<Warning :warning="warning" v-if="warning" />
	</div>
</template>
