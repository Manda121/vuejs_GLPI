<script setup>
import { ref, computed, watch } from 'vue';
import axios from 'axios';
import { XMLParser } from 'fast-xml-parser';
import Loading from '@/components/inc/Loading.vue';
import Error from '@/components/inc/Error.vue';
import Warning from '@/components/inc/Warning.vue';

const props = defineProps({
	order: { type: Object, default: null }
});
const emit = defineEmits(['close', 'done']);

const loading = ref(false);
const error = ref(null);
const warning = ref(null);
const multiplier = ref(1);
const sourceOrder = ref(null);
const sourceCart = ref(null);
const baseRows = ref([]);
const stockMap = ref({});
const isRunning = ref(false);

const parser = new XMLParser({});
const api = axios.create({
	baseURL: '/api',
	headers: {
		'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':'),
		'Content-Type': 'application/xml'
	}
});

const safeNumber = (value) => {
	const num = parseFloat(value);
	return Number.isNaN(num) ? 0 : num;
};

const extractId = (value) => {
	if (value == null) return '';
	if (typeof value === 'object') {
		return String(value['#text'] || value.id || '');
	}
	return String(value);
};

const rowKey = (idProduct, idProductAttribute) => `${idProduct}-${idProductAttribute || 0}`;

const getMultiplierValue = () => {
	const value = parseInt(multiplier.value, 10);
	return Number.isNaN(value) || value < 1 ? 1 : value;
};

const displayRows = computed(() => {
	const factor = getMultiplierValue();
	return baseRows.value.map((row) => {
		const key = rowKey(row.id_product, row.id_product_attribute);
		const stock = stockMap.value[key];
		const needed = row.quantity * factor;
		const hasStock = typeof stock === 'number' ? stock >= needed : null;
		return {
			...row,
			quantityNeeded: needed,
			stock,
			hasStock
		};
	});
});

const getStockAvailable = async (productId, combinationId) => {
	const response = await api.get('/stock_availables', {
		params: {
			'filter[id_product]': productId,
			'filter[id_product_attribute]': combinationId || 0,
			display: 'full'
		}
	});
	const jsonObj = parser.parse(response.data);
	const data = jsonObj?.prestashop?.stock_availables?.stock_available;
	const stock = Array.isArray(data) ? data[0] : data;
	return stock ? safeNumber(stock.quantity) : null;
};

const getOrderIdFromResponse = (response) => {
	const location = response?.headers?.location || response?.headers?.Location;
	if (location) {
		const match = String(location).match(/\/(\d+)(?:\?.*)?$/);
		if (match) return match[1];
	}
	if (typeof response?.data === 'string' && response.data.includes('<prestashop')) {
		const jsonObj = parser.parse(response.data);
		return jsonObj?.prestashop?.order?.id || null;
	}
	return null;
};

const buildCartXml = (payload, rows) => {
	const rowsXml = rows.map((row) => {
		return `        <cart_row>
		  <id_product>${row.id_product}</id_product>
		  <id_product_attribute>${row.id_product_attribute || 0}</id_product_attribute>
		  <id_address_delivery>${payload.id_address_delivery}</id_address_delivery>
		  <quantity>${row.quantity}</quantity>
		</cart_row>`;
	}).join('\n');

	return `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
  <cart>
	<id_customer>${payload.id_customer}</id_customer>
	<id_address_delivery>${payload.id_address_delivery}</id_address_delivery>
	<id_address_invoice>${payload.id_address_invoice}</id_address_invoice>
	<id_currency>${payload.id_currency}</id_currency>8
	<id_lang>${payload.id_lang}</id_lang>
	<id_carrier>${payload.id_carrier}</id_carrier>
	<id_shop_group>${payload.id_shop_group}</id_shop_group>
	<id_shop>${payload.id_shop}</id_shop>
	<secure_key>${payload.secure_key}</secure_key>
	<associations>
	  <cart_rows>
${rowsXml}
	  </cart_rows>
	</associations>
  </cart>
</prestashop>`;
};

const buildOrderXml = (payload) => `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
  <order>
	<id_cart>${payload.id_cart}</id_cart>
	<id_customer>${payload.id_customer}</id_customer>
	<id_address_delivery>${payload.id_address_delivery}</id_address_delivery>
	<id_address_invoice>${payload.id_address_invoice}</id_address_invoice>
	<id_currency>${payload.id_currency}</id_currency>
	<id_lang>${payload.id_lang}</id_lang>
	<id_carrier>${payload.id_carrier}</id_carrier>
	<module>${payload.module}</module>
	<payment>${payload.payment}</payment>
	<total_paid>${payload.total_paid}</total_paid>
	<total_paid_tax_incl>${payload.total_paid_tax_incl}</total_paid_tax_incl>
	<total_paid_tax_excl>${payload.total_paid_tax_excl}</total_paid_tax_excl>
	<total_paid_real>${payload.total_paid_real}</total_paid_real>
	<total_products>${payload.total_products}</total_products>
	<total_products_wt>${payload.total_products_wt}</total_products_wt>
	<total_shipping>${payload.total_shipping}</total_shipping>
	<total_shipping_tax_incl>${payload.total_shipping_tax_incl}</total_shipping_tax_incl>
	<total_shipping_tax_excl>${payload.total_shipping_tax_excl}</total_shipping_tax_excl>
	<total_discounts>${payload.total_discounts}</total_discounts>
	<total_discounts_tax_incl>${payload.total_discounts_tax_incl}</total_discounts_tax_incl>
	<total_discounts_tax_excl>${payload.total_discounts_tax_excl}</total_discounts_tax_excl>
	<conversion_rate>${payload.conversion_rate}</conversion_rate>
	<current_state>${payload.current_state}</current_state>
  </order>
</prestashop>`;

const loadOrderData = async (orderId) => {
	if (!orderId) return;
	loading.value = true;
	error.value = null;
	warning.value = null;
	baseRows.value = [];
	stockMap.value = {};

	try {
		const orderResponse = await api.get(`/orders/${orderId}`);
		const order = parser.parse(orderResponse.data)?.prestashop?.order;
		sourceOrder.value = order || null;

		const cartId = extractId(order?.id_cart || props.order?.id_cart);
		if (!cartId) {
			warning.value = 'Aucun panier associe a cette commande.';
			return;
		}

		const cartResponse = await api.get(`/carts/${cartId}`, { params: { display: 'full' } });
		const cart = parser.parse(cartResponse.data)?.prestashop?.cart;
		sourceCart.value = cart || null;

		const rows = Array.isArray(cart?.associations?.cart_rows?.cart_row)
			? cart.associations.cart_rows.cart_row
			: cart?.associations?.cart_rows?.cart_row
				? [cart.associations.cart_rows.cart_row]
				: [];

		const merged = [];
		const indexByKey = new Map();
		rows.forEach((row) => {
			const idProduct = extractId(row.id_product);
			const idProductAttribute = extractId(row.id_product_attribute) || '0';
			const quantity = safeNumber(extractId(row.quantity));
			const key = rowKey(idProduct, idProductAttribute);

			if (indexByKey.has(key)) {
				const idx = indexByKey.get(key);
				merged[idx].quantity += quantity;
			} else {
				indexByKey.set(key, merged.length);
				merged.push({
					id_product: idProduct,
					id_product_attribute: idProductAttribute,
					quantity
				});
			}
		});

		baseRows.value = merged;

		const stockEntries = await Promise.all(merged.map((row) => {
			return getStockAvailable(row.id_product, row.id_product_attribute);
		}));

		const newStockMap = {};
		merged.forEach((row, idx) => {
			newStockMap[rowKey(row.id_product, row.id_product_attribute)] = stockEntries[idx];
		});
		stockMap.value = newStockMap;
	} catch (err) {
		error.value = 'Erreur lors du chargement de la commande.';
		console.error(err);
	} finally {
		loading.value = false;
	}
};

const resolveAddressIds = async () => {
	const order = sourceOrder.value || {};
	const cart = sourceCart.value || {};
	const idDelivery = extractId(cart.id_address_delivery) || extractId(order.id_address_delivery) || '0';
	const idInvoice = extractId(cart.id_address_invoice) || extractId(order.id_address_invoice) || '0';

	if (idDelivery !== '0' && idInvoice !== '0') {
		return { idDelivery, idInvoice };
	}

	const customerId = extractId(order.id_customer || cart.id_customer) || '0';
	const customerRes = await api.get(`/customers/${customerId}`);
	const customer = parser.parse(customerRes.data)?.prestashop?.customer;

	const addressXml = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
  <address>
	<id_customer>${customerId}</id_customer>
	<alias>Adresse duplication</alias>
	<lastname>${customer?.lastname || 'Client'}</lastname>
	<firstname>${customer?.firstname || 'Client'}</firstname>
	<address1>Adresse par defaut</address1>
	<city>Antananarivo</city>
	<id_country>8</id_country>
	<postcode>00000</postcode>
	<deleted>0</deleted>
  </address>
</prestashop>`;

	const addressResponse = await api.post('/addresses', addressXml, {
		headers: { 'Content-Type': 'application/xml' }
	});

	let newId = null;
	const location = addressResponse?.headers?.location || addressResponse?.headers?.Location;
	if (location) {
		const match = String(location).match(/\/(\d+)(?:\?.*)?$/);
		if (match) newId = match[1];
	}
	if (!newId && typeof addressResponse.data === 'string' && addressResponse.data.includes('<prestashop')) {
		const jsonObj = parser.parse(addressResponse.data);
		newId = jsonObj?.prestashop?.address?.id || null;
	}

	return { idDelivery: String(newId || '0'), idInvoice: String(newId || '0') };
};

const duplicateOrder = async () => {
	if (isRunning.value) return;
	warning.value = null;
	error.value = null;
	const order = sourceOrder.value;
	const cart = sourceCart.value;
	if (!order || !cart) {
		warning.value = 'Commande non chargee.';
		return;
	}

	const factor = getMultiplierValue();
	multiplier.value = factor;
	const invalidRows = displayRows.value.filter((row) => row.hasStock === false);
	if (invalidRows.length > 0) {
		warning.value = 'Stock insuffisant pour certains produits.';
		return;
	}

	isRunning.value = true;

	try {
		const addressIds = await resolveAddressIds();
		const payload = {
			id_customer: extractId(order.id_customer || cart.id_customer),
			id_address_delivery: addressIds.idDelivery,
			id_address_invoice: addressIds.idInvoice,
			id_currency: extractId(order.id_currency || cart.id_currency),
			id_lang: extractId(order.id_lang || cart.id_lang),
			id_carrier: extractId(order.id_carrier || cart.id_carrier || 1),
			id_shop_group: extractId(cart.id_shop_group || 1),
			id_shop: extractId(cart.id_shop || 1),
			secure_key: extractId(cart.secure_key || order.secure_key || '')
		};

		const cartRows = displayRows.value.map((row) => ({
			id_product: row.id_product,
			id_product_attribute: row.id_product_attribute,
			quantity: row.quantityNeeded
		}));

		const cartXml = buildCartXml(payload, cartRows);
		const cartResponse = await api.post('/carts', cartXml, {
			headers: { 'Content-Type': 'application/xml' }
		});

		let newCartId = null;
		const cartLocation = cartResponse?.headers?.location || cartResponse?.headers?.Location;
		if (cartLocation) {
			const match = String(cartLocation).match(/\/(\d+)(?:\?.*)?$/);
			if (match) newCartId = match[1];
		}
		if (!newCartId && typeof cartResponse.data === 'string' && cartResponse.data.includes('<prestashop')) {
			const cartObj = parser.parse(cartResponse.data);
			newCartId = cartObj?.prestashop?.cart?.id || null;
		}

		if (!newCartId) {
			throw new Error('Creation du panier duplique echouee.');
		}

		const scale = (value) => (safeNumber(value) * factor).toFixed(6);

		const orderXml = buildOrderXml({
			id_cart: newCartId,
			id_customer: payload.id_customer,
			id_address_delivery: payload.id_address_delivery,
			id_address_invoice: payload.id_address_invoice,
			id_currency: payload.id_currency,
			id_lang: payload.id_lang,
			id_carrier: payload.id_carrier,
			module: order.module || 'ps_checkpayment',
			payment: order.payment || 'Paiement',
			total_paid: scale(order.total_paid),
			total_paid_tax_incl: scale(order.total_paid_tax_incl),
			total_paid_tax_excl: scale(order.total_paid_tax_excl),
			total_paid_real: '0.000000',
			total_products: scale(order.total_products),
			total_products_wt: scale(order.total_products_wt),
			total_shipping: scale(order.total_shipping),
			total_shipping_tax_incl: scale(order.total_shipping_tax_incl),
			total_shipping_tax_excl: scale(order.total_shipping_tax_excl),
			total_discounts: scale(order.total_discounts),
			total_discounts_tax_incl: scale(order.total_discounts_tax_incl),
			total_discounts_tax_excl: scale(order.total_discounts_tax_excl),
			conversion_rate: extractId(order.conversion_rate || 1),
			current_state: extractId(order.current_state || 2)
		});

		const orderResponse = await api.post('/orders', orderXml, {
			headers: { 'Content-Type': 'application/xml' }
		});

		const newOrderId = getOrderIdFromResponse(orderResponse);
		if (!newOrderId) {
			throw new Error('Creation de la commande dupliquee echouee.');
		}

		emit('done', newOrderId);
		emit('close');
	} catch (err) {
		error.value = err?.message || 'Erreur lors de la duplication.';
		console.error(err);
	} finally {
		isRunning.value = false;
	}
};

watch(
	() => props.order,
	(newOrder) => {
		if (newOrder?.id) {
			loadOrderData(newOrder.id);
		} else {
			sourceOrder.value = null;
			sourceCart.value = null;
			baseRows.value = [];
			stockMap.value = {};
		}
	},
	{ immediate: true }
);

watch(multiplier, (value) => {
	const normalized = getMultiplierValue();
	if (String(value) !== String(normalized)) {
		multiplier.value = normalized;
	}
});
</script>

<template>
	<div class="duplicate-order">
		<h3>Dupliquer la commande</h3>

		<Loading v-if="loading" message="Chargement commande..." />
		<Error v-if="error" :error="error" />
		<Warning v-if="warning" :warning="warning" />

		<div v-if="props.order">
			<p>Commande: #{{ props.order.id }}</p>

			<label>
				Multiplier les quantites:
				<input type="number" min="1" v-model.number="multiplier" />
			</label>

			<div>
				<button @click="duplicateOrder" :disabled="isRunning">Dupliquer</button>
				<button @click="emit('close')" :disabled="isRunning">Fermer</button>
			</div>
		</div>

		<table v-if="displayRows.length" border="1">
			<thead>
				<tr>
					<th>Produit</th>
					<th>Declinaison</th>
					<th>Quantite</th>
					<th>Quantite x</th>
					<th>Stock</th>
					<th>Etat</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="row in displayRows" :key="rowKey(row.id_product, row.id_product_attribute)">
					<td>{{ row.id_product }}</td>
					<td>{{ row.id_product_attribute || 0 }}</td>
					<td>{{ row.quantity }}</td>
					<td>{{ row.quantityNeeded }}</td>
					<td>{{ row.stock != null ? row.stock : 'N/A' }}</td>
					<td>
						<span v-if="row.hasStock === true">OK</span>
						<span v-else-if="row.hasStock === false">Insuffisant</span>
						<span v-else>Inconnu</span>
					</td>
				</tr>
			</tbody>
		</table>
	</div>
</template>

<style scoped>
.duplicate-order{
    position: absolute;
}
</style>