<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { XMLParser } from 'fast-xml-parser';
import Loading from '@/components/inc/Loading.vue';
import Error from '@/components/inc/Error.vue';
import Warning from '@/components/inc/Warning.vue';

const loading = ref(false);
const error = ref(null);
const warning = ref(null);

const rows = ref([]);

const reservedStates = new Set([2, 3]);

const parser = new XMLParser({
	ignoreAttributes: false,
	attributeNamePrefix: '@_',
	parseTagValue: true,
	trimValues: true
});

const api = axios.create({
	baseURL: '/api',
	headers: { 'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':') }
});

const normalizeToArray = (value) => {
	if (!value) return [];
	return Array.isArray(value) ? value : [value];
};

const normalizeId = (value) => {
	if (value == null) return '';
	if (typeof value === 'object') {
		return String(value['#text'] || value.id || '');
	}
	return String(value);
};

const parseNumber = (value) => {
	const num = parseFloat(value);
	return Number.isNaN(num) ? 0 : num;
};

const pickLangValue = (node) => {
	if (!node) return '';
	if (typeof node === 'string') return node;
	if (node['#text']) return node['#text'];
	const languages = node.language;
	if (Array.isArray(languages)) {
		const fr = languages.find((lang) => String(lang.id || lang['@_id']) === '1');
		return fr?.['#text'] || fr || languages[0]?.['#text'] || languages[0] || '';
	}
	if (languages && typeof languages === 'object') {
		return languages['#text'] || languages || '';
	}
	return '';
};

const fetchCategories = async () => {
	const response = await api.get('/categories', { params: { display: 'full' } });
	const data = parser.parse(response.data)?.prestashop?.categories?.category;
	const list = normalizeToArray(data);
	const map = {};

	list.forEach((cat) => {
		const id = normalizeId(cat.id);
		const label = pickLangValue(cat.name);
		if (id) {
			map[id] = label || `Categorie ${id}`;
		}
	});

	return map;
};

const fetchProducts = async () => {
	const response = await api.get('/products', { params: { display: 'full' } });
	const data = parser.parse(response.data)?.prestashop?.products?.product;
	const list = normalizeToArray(data);
	const map = {};

	list.forEach((product) => {
		const id = normalizeId(product.id);
		const categoryId = normalizeId(product.id_category_default);
		if (id) {
			map[id] = categoryId || '0';
		}
	});

	return map;
};

const fetchStockAvailables = async () => {
	const response = await api.get('/stock_availables', { params: { display: 'full' } });
	const data = parser.parse(response.data)?.prestashop?.stock_availables?.stock_available;
	return normalizeToArray(data);
};

const fetchOrders = async () => {
	const response = await api.get('/orders', { params: { display: 'full' } });
	const data = parser.parse(response.data)?.prestashop?.orders?.order;
	return normalizeToArray(data);
};

const buildTable = async () => {
	loading.value = true;
	error.value = null;
	warning.value = null;
	rows.value = [];

	try {
		const [categoryMap, productCategoryMap, stockList, ordersList] = await Promise.all([
			fetchCategories(),
			fetchProducts(),
			fetchStockAvailables(),
			fetchOrders()
		]);

		const availableByCategory = {};
		const reservedByCategory = {};

		stockList.forEach((stock) => {
			const productId = normalizeId(stock.id_product);
			const attributeId = normalizeId(stock.id_product_attribute);
			if (!productId) return;
			if (attributeId && attributeId !== '0') return;

			const categoryId = productCategoryMap[productId] || '0';
			const qty = parseNumber(stock.quantity);
			availableByCategory[categoryId] = (availableByCategory[categoryId] || 0) + qty;
		});

		ordersList.forEach((order) => {
			const stateId = parseInt(normalizeId(order.current_state), 10);
			if (!reservedStates.has(stateId)) return;

			const orderRows = normalizeToArray(order?.associations?.order_rows?.order_row);
			orderRows.forEach((row) => {
				const productId = normalizeId(row.product_id || row.id_product);
				if (!productId) return;
				const categoryId = productCategoryMap[productId] || '0';
				const qty = parseNumber(row.product_quantity || 0);
				reservedByCategory[categoryId] = (reservedByCategory[categoryId] || 0) + qty;
			});
		});

		const categoryIds = new Set([
			...Object.keys(availableByCategory),
			...Object.keys(reservedByCategory)
		]);

		const result = [];
		categoryIds.forEach((categoryId) => {
			const name = categoryMap[categoryId] || `Categorie ${categoryId}`;
			const available = availableByCategory[categoryId] || 0;
			const reserved = reservedByCategory[categoryId] || 0;
			const physical = available + reserved;

			result.push({
				category: name,
				physical,
				reserved,
				available
			});
		});

		rows.value = result.sort((a, b) => a.category.localeCompare(b.category));
		if (rows.value.length === 0) {
			warning.value = 'Aucune donnee disponible.';
		}
	} catch (err) {
		error.value = 'Erreur lors du chargement du dashboard stock.';
		console.error(err);
	} finally {
		loading.value = false;
	}
};

onMounted(buildTable);
</script>

<template>
	<div class="stock-dashboard">
		<h3>Dashboard Stock</h3>

		<Loading v-if="loading" message="Chargement des stocks..." />
		<Warning v-else-if="warning" :warning="warning" />
		<Error v-else-if="error" :error="error" />

		<table v-else class="stock-table">
			<thead>
				<tr>
					<th>Categorie</th>
					<th>Qte physique</th>
					<th>Qte reservee</th>
					<th>Qte disponible</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="row in rows" :key="row.category">
					<td>{{ row.category }}</td>
					<td>{{ row.physical }}</td>
					<td>{{ row.reserved }}</td>
					<td>{{ row.available }}</td>
				</tr>
			</tbody>
		</table>
	</div>
</template>
