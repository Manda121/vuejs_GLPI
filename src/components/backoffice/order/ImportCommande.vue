<script setup>
import { ref, inject, watch } from 'vue';
import axios from 'axios';
import { XMLParser, XMLBuilder } from 'fast-xml-parser';
import pLimit from 'p-limit';
import Loading from '../../inc/Loading.vue';
import Warning from '../../inc/Warning.vue';
import Error from '../../inc/Error.vue';
import {
    validateCommandeCsv,
    hasResultErrors,
    isDateDDMMYYYY
} from '@/utils/csvImportValidation';

const reinitialiserTout = inject('reinitialiserTout', null);

const runSignal = defineModel('runSignal');
const emit = defineEmits(['done']);
const isRunning = ref(false);

const fileRef = ref(null);
const separator = ref(',');
const loading = ref(false);
const warning = ref(null);
const error = ref(null);
const results = ref([]);
const total = ref(0);
const done = ref(0);

const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    parseTagValue: true,
    trimValues: true
});

const defaultLangId = 1;
const defaultCurrencyId = 1;
const defaultCarrierId = 1;
const defaultShopId = 1;
const defaultShopGroupId = 1;
const defaultCountryId = 8;
const defaultCustomerGroupId = 3;
const defaultCity = 'Antananarivo';
const defaultPostcode = '00000';

const api = axios.create({
    baseURL: '/api',
    headers: {
        'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':')
    }
});

const productCache = ref({});
const taxRateCache = ref({});
const optionValueCache = ref({});
const combinationCache = ref({});
const orderStateCache = ref({});
const customerInflight = new Map();
const addressInflight = new Map();

function parseNumber(value) {
    if (value === null || value === undefined) return null;
    const normalized = String(value).replace(',', '.').replace('%', '').trim();
    const num = Number(normalized);
    return Number.isNaN(num) ? null : num;
}

function normalizeText(value) {
    return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

function parseCsv(text, sep) {
    const rows = [];
    let row = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const next = text[i + 1];

        if (char === '"') {
            if (inQuotes && next === '"') {
                current += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === sep && !inQuotes) {
            row.push(current.trim());
            current = '';
        } else if ((char === '\n' || char === '\r') && !inQuotes) {
            if (current.length || row.length) {
                row.push(current.trim());
                rows.push(row);
                row = [];
                current = '';
            }
            if (char === '\r' && next === '\n') {
                i++;
            }
        } else {
            current += char;
        }
    }

    if (current.length || row.length) {
        row.push(current.trim());
        rows.push(row);
    }

    return rows.filter((r) => r.some((cell) => cell !== ''));
}

function findIndex(headers, names) {
    const lower = headers.map((h) => h.toLowerCase());
    for (let i = 0; i < names.length; i++) {
        const name = names[i].toLowerCase();
        const idx = lower.indexOf(name);
        if (idx !== -1) return idx;
    }
    return -1;
}

function normalizeDateTime(value) {
    if (!isDateDDMMYYYY(value)) return '';
    const trimmed = String(value || '').trim();
    const match = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) return '';
    return `${match[3]}-${match[2]}-${match[1]} 00:00:00`;
}

async function failImport(message) {
    if (reinitialiserTout) {
        await reinitialiserTout();
    }
    error.value = message + (reinitialiserTout ? ' Reinitialisation effectuee (tout ou rien).' : '');
}

function parseAchat(value) {
    const items = [];
    if (!value) return items;
    const regex = /\(\s*"([^"]*)"\s*;\s*(\d+)\s*;\s*"([^"]*)"\s*\)/g;
    let match = null;
    while ((match = regex.exec(value)) !== null) {
        items.push({
            reference: match[1],
            quantity: parseInt(match[2], 10),
            karazany: match[3] || ''
        });
    }
    return items;
}

async function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result || '');
        reader.onerror = () => reject(reader.error);
        reader.readAsText(file);
    });
}

async function getCustomerByEmail(email) {
    const response = await api.get('/customers', {
        params: {
            'filter[email]': email,
            display: 'full'
        }
    });
    const jsonObj = parser.parse(response.data);
    const data = jsonObj?.prestashop?.customers?.customer;
    if (!data) return null;
    return Array.isArray(data) ? data[0] : data;
}

async function getCustomerById(id) {
    const response = await api.get(`/customers/${id}`);
    const jsonObj = parser.parse(response.data);
    return jsonObj?.prestashop?.customer || null;
}

function buildCustomerXml(payload) {
    const builder = new XMLBuilder({ format: true, attributeNamePrefix: '@_', ignoreAttributes: false });
    const customerData = {
        prestashop: {
            '@_xmlns:xlink': 'http://www.w3.org/1999/xlink',
            customer: payload
        }
    };
    return `<?xml version="1.0" encoding="UTF-8"?>\n${builder.build(customerData)}`;
}

async function ensureCustomer(nom, email, pwd) {
    const key = String(email || '').trim().toLowerCase();
    if (customerInflight.has(key)) return await customerInflight.get(key);

    const task = (async () => {
        const existing = await getCustomerByEmail(email);
        if (existing) {
            const full = await getCustomerById(existing.id);
            return { id: existing.id, secure_key: full?.secure_key || existing.secure_key || '' };
        }

        const payload = {
            lastname: nom,
            firstname: nom || 'Client',
            email: email,
            passwd: pwd,
            active: 1,
            id_default_group: defaultCustomerGroupId,
            id_lang: defaultLangId,
            newsletter: 0,
            optin: 0,
            is_guest: 0,
            deleted: 0
        };

        const xml = buildCustomerXml(payload);
        const response = await api.post('/customers', xml, {
            headers: { 'Content-Type': 'application/xml' }
        });

        let newId = null;
        const location = response?.headers?.location || response?.headers?.Location;
        if (location) {
            const match = String(location).match(/\/(\d+)(?:\?.*)?$/);
            if (match) newId = match[1];
        }

        if (!newId && typeof response.data === 'string' && response.data.includes('<prestashop')) {
            const jsonObj = parser.parse(response.data);
            newId = jsonObj?.prestashop?.customer?.id || null;
        }

        if (!newId) return null;
        const full = await getCustomerById(newId);
        return { id: newId, secure_key: full?.secure_key || '' };
    })();

    customerInflight.set(key, task);
    try {
        return await task;
    } finally {
        customerInflight.delete(key);
    }
}

async function ensureAddress(idCustomer, lastname, firstname, address1) {
    const normalizedAddress = normalizeText(address1);
    const normalizedLast = normalizeText(lastname);
    const inflightKey = `${idCustomer}|${normalizedAddress}|${normalizedLast}`;
    if (addressInflight.has(inflightKey)) return await addressInflight.get(inflightKey);

    const task = (async () => {
    const response = await api.get('/addresses', {
        params: {
            'filter[id_customer]': idCustomer,
            display: 'full'
        }
    });
    const jsonObj = parser.parse(response.data);
    const data = jsonObj?.prestashop?.addresses?.address;
    const addresses = Array.isArray(data) ? data : data ? [data] : [];

    const existing = addresses.find((addr) => {
        const addr1 = normalizeText(addr.address1 || '');
        const last = normalizeText(addr.lastname || '');
        return addr1 === normalizedAddress && last === normalizedLast;
    });

    if (existing) return existing.id;

    const builder = new XMLBuilder({ format: true, attributeNamePrefix: '@_', ignoreAttributes: false });
    const addressData = {
        prestashop: {
            '@_xmlns:xlink': 'http://www.w3.org/1999/xlink',
            address: {
                id_customer: idCustomer,
                alias: 'Adresse import CSV',
                lastname: lastname,
                firstname: firstname || lastname || 'Client',
                address1: address1,
                city: defaultCity,
                id_country: defaultCountryId,
                postcode: defaultPostcode,
                deleted: 0
            }
        }
    };
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${builder.build(addressData)}`;

    const createResponse = await api.post('/addresses', xml, {
        headers: { 'Content-Type': 'application/xml' }
    });

    let newId = null;
    const location = createResponse?.headers?.location || createResponse?.headers?.Location;
    if (location) {
        const match = String(location).match(/\/(\d+)(?:\?.*)?$/);
        if (match) newId = match[1];
    }

    if (!newId && typeof createResponse.data === 'string' && createResponse.data.includes('<prestashop')) {
        const dataObj = parser.parse(createResponse.data);
        newId = dataObj?.prestashop?.address?.id || null;
    }

        return newId;
    })();

    addressInflight.set(inflightKey, task);
    try {
        return await task;
    } finally {
        addressInflight.delete(inflightKey);
    }
}

async function loadProductByReference(reference) {
    if (productCache.value[reference]) return productCache.value[reference];

    const response = await api.get('/products', {
        params: {
            'filter[reference]': reference,
            display: 'full'
        }
    });

    const jsonObj = parser.parse(response.data);
    const data = jsonObj?.prestashop?.products?.product;
    if (!data) return null;
    const product = Array.isArray(data) ? data[0] : data;
    const payload = {
        id: product.id,
        price_ht: parseNumber(product.price) ?? 0,
        id_tax_rules_group: product.id_tax_rules_group || 0,
        name: product.name,
        reference: product.reference,
        ean13: product.ean13,
        upc: product.upc,
        mpn: product.mpn,
        wholesale_price: parseNumber(product.wholesale_price) ?? parseNumber(product.price) ?? 0
    };
    productCache.value[reference] = payload;
    return payload;
}

async function getTaxRateForGroup(groupId) {
    if (!groupId) return 0;
    if (taxRateCache.value[groupId]) return taxRateCache.value[groupId];

    const rulesResponse = await api.get('/tax_rules', {
        params: { 'filter[id_tax_rules_group]': groupId, display: 'full' }
    });
    const rulesObj = parser.parse(rulesResponse.data);
    const rules = rulesObj?.prestashop?.tax_rules?.tax_rule;
    const rule = Array.isArray(rules) ? rules[0] : rules;

    if (!rule || !rule.id_tax) {
        taxRateCache.value[groupId] = 0;
        console.log('no taxe ' + groupId);
        return 0;
    }

    const taxResponse = await api.get(`/taxes/${rule.id_tax}`);
    const taxObj = parser.parse(taxResponse.data);
    console.log('taxe obj', taxObj?.prestashop?.tax?.rate);
    const rate = parseNumber(taxObj?.prestashop?.tax?.rate) ?? 0;
    taxRateCache.value[groupId] = rate;
    return rate;
}

async function loadOptionValues() {
    if (Object.keys(optionValueCache.value).length > 0) return;

    const response = await api.get('/product_option_values', { params: { display: 'full' } });
    const jsonObj = parser.parse(response.data);
    const data = jsonObj?.prestashop?.product_option_values?.product_option_value;
    const values = Array.isArray(data) ? data : data ? [data] : [];

    values.forEach((val) => {
        const nameNode = val.name?.language;
        const id = val.id;
        if (Array.isArray(nameNode)) {
            nameNode.forEach((lng) => {
                if (lng && lng['#text']) {
                    optionValueCache.value[normalizeText(lng['#text'])] = id;
                }
            });
        } else if (nameNode && nameNode['#text']) {
            optionValueCache.value[normalizeText(nameNode['#text'])] = id;
        }
    });
}

async function getCombinationByValue(productId, valueName) {
    if (!valueName) return { id: 0, impact_ht: 0 };
    await loadOptionValues();

    const valueId = optionValueCache.value[normalizeText(valueName)];
    if (!valueId) return null;

    if (!combinationCache.value[productId]) {
        const response = await api.get('/combinations', {
            params: { 'filter[id_product]': productId, display: 'full' }
        });
        const jsonObj = parser.parse(response.data);
        const data = jsonObj?.prestashop?.combinations?.combination;
        combinationCache.value[productId] = Array.isArray(data) ? data : data ? [data] : [];
    }

    const combos = combinationCache.value[productId] || [];
    for (let i = 0; i < combos.length; i++) {
        const combo = combos[i];
        const values = combo?.associations?.product_option_values?.product_option_value;
        const list = Array.isArray(values) ? values : values ? [values] : [];
        const found = list.some((val) => String(val.id) === String(valueId));
        if (found) {
            return { id: combo.id, impact_ht: parseNumber(combo.price) ?? 0 };
        }
    }

    return null;
}

async function loadOrderStates() {
    if (Object.keys(orderStateCache.value).length > 0) return;

    const response = await api.get('/order_states', { params: { display: 'full' } });
    const jsonObj = parser.parse(response.data);
    const data = jsonObj?.prestashop?.order_states?.order_state;
    const states = Array.isArray(data) ? data : data ? [data] : [];

    states.forEach((state) => {
        const nameNode = state.name?.language;
        const id = state.id;
        if (Array.isArray(nameNode)) {
            nameNode.forEach((lng) => {
                if (lng && lng['#text']) {
                    orderStateCache.value[normalizeText(lng['#text'])] = id;
                }
            });
        } else if (nameNode && nameNode['#text']) {
            orderStateCache.value[normalizeText(nameNode['#text'])] = id;
        }
    });
}

async function getOrderStateId(label) {
    if (!label) return null;
    await loadOrderStates();
    return orderStateCache.value[normalizeText(label)] || null;
}

function getPaymentInfo(etat) {
    const normalized = normalizeText(etat);
    if (normalized.includes('livraison')) {
        return { module: 'ps_cashondelivery', payment: 'Paiement a la livraison' };
    }
    if (normalized.includes('cheque') || normalized.includes('check')) {
        return { module: 'ps_checkpayment', payment: 'Cheque' };
    }
    if (normalized.includes('accepte')) {
        return { module: 'ps_checkpayment', payment: 'Paiement accepte' };
    }
    if (normalized.includes('erreur')) {
        return { module: 'ps_checkpayment', payment: 'Erreur de paiement' };
    }
    return { module: 'ps_checkpayment', payment: 'Paiement' };
}

function buildCartXml(cart) {
    const builder = new XMLBuilder({ format: true, attributeNamePrefix: '@_', ignoreAttributes: false });
    const cartData = {
        prestashop: {
            '@_xmlns:xlink': 'http://www.w3.org/1999/xlink',
            cart: {
                id: cart.id || undefined,
                id_customer: cart.id_customer,
                id_address_delivery: cart.id_address_delivery,
                id_address_invoice: cart.id_address_invoice,
                id_currency: cart.id_currency,
                id_lang: cart.id_lang,
                id_carrier: cart.id_carrier,
                id_shop: cart.id_shop,
                id_shop_group: cart.id_shop_group,
                secure_key: cart.secure_key,
                date_add: cart.date_add,
                date_upd: cart.date_upd,
                associations: {
                    cart_rows: {
                        cart_row: cart.rows
                    }
                }
            }
        }
    };
    console.log('Cart XML', cart.date_add);
    return `<?xml version="1.0" encoding="UTF-8"?>\n${builder.build(cartData)}`;
}

function buildOrderXml(order) {
    const builder = new XMLBuilder({ format: true, attributeNamePrefix: '@_', ignoreAttributes: false });
    const orderData = {
        prestashop: {
            '@_xmlns:xlink': 'http://www.w3.org/1999/xlink',
            order: order
        }
    };
    return `<?xml version="1.0" encoding="UTF-8"?>\n${builder.build(orderData)}`;
}

function buildOrderPaymentXml(payment) {
    const builder = new XMLBuilder({ format: true, attributeNamePrefix: '@_', ignoreAttributes: false });
    const paymentData = {
        prestashop: {
            '@_xmlns:xlink': 'http://www.w3.org/1999/xlink',
            order_payment: {
                id: payment.id || undefined,
                order_reference: payment.order_reference,
                id_currency: payment.id_currency,
                amount: payment.amount,
                payment_method: payment.payment_method,
                transaction_id: payment.transaction_id,
                date_add: payment.date_add
            }
        }
    };
    return `<?xml version="1.0" encoding="UTF-8"?>\n${builder.build(paymentData)}`;
}

function buildOrderHistoryXml(history) {
    const builder = new XMLBuilder({ format: true, attributeNamePrefix: '@_', ignoreAttributes: false });
    const historyData = {
        prestashop: {
            '@_xmlns:xlink': 'http://www.w3.org/1999/xlink',
            order_history: history
        }
    };
    return `<?xml version="1.0" encoding="UTF-8"?>\n${builder.build(historyData)}`;
}

function listFromPrestaShop(node) {
    if (!node) return [];
    return Array.isArray(node) ? node : [node];
}

async function getStockAvailable(productId, combinationId) {
    const response = await api.get('/stock_availables', {
        params: {
            'filter[id_product]': productId,
            'filter[id_product_attribute]': combinationId,
            display: 'full'
        }
    });
    const jsonObj = parser.parse(response.data);
    const data = jsonObj?.prestashop?.stock_availables?.stock_available;
    return Array.isArray(data) ? data[0] : data;
}

async function addStockMovement(product, combinationId, quantity, dateAdd, options = {}) {
    if (!product || !quantity) return;

    const stock = await getStockAvailable(product.id, combinationId || 0);
    if (!stock || !stock.id) return;

    const sign = options.sign ?? -1;
    const reasonId = options.reasonId ?? (sign > 0 ? 1 : 2);
    const nomProduit = Array.isArray(product.name?.language)
        ? product.name.language[0]
        : (product.name?.language?.['#text'] || product.name?.language || 'Produit Import');

    const builder = new XMLBuilder({ format: true, attributeNamePrefix: '@_', ignoreAttributes: false });
    const stockMvtPayload = {
        prestashop: {
            stock_mvt: {
                id_product: product.id,
                id_product_attribute: combinationId || 0,
                id_warehouse: 0,
                id_currency: defaultCurrencyId,
                id_employee: 1,
                id_stock: stock.id_stock || stock.id,
                id_stock_mvt_reason: reasonId,
                id_order: 0,
                id_supply_order: 0,
                product_name: {
                    language: {
                        '@_id': '1',
                        '#text': nomProduit
                    }
                },
                ean13: product.ean13 || '',
                upc: product.upc || '',
                reference: product.reference || '',
                mpn: product.mpn || '',
                physical_quantity: Math.abs(quantity),
                sign: sign,
                last_wa: 0,
                current_wa: 0,
                price_te: parseFloat(product.wholesale_price).toFixed(6),
                date_add: dateAdd,
                management_type: 'WA'
            }
        }
    };

    const xmlMvtData = `<?xml version="1.0" encoding="UTF-8"?>\n${builder.build(stockMvtPayload)}`;

    const createResponse = await api.post('/stock_movements', xmlMvtData, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8' }
    });

    let mvtId = null;
    const location = createResponse?.headers?.location || createResponse?.headers?.Location;
    if (location) {
        const match = String(location).match(/\/(\d+)(?:\?.*)?$/);
        if (match) mvtId = match[1];
    }
    if (!mvtId && typeof createResponse.data === 'string' && createResponse.data.includes('<prestashop')) {
        const mvtObj = parser.parse(createResponse.data);
        mvtId = mvtObj?.prestashop?.stock_mvt?.id || null;
    }

    if (!mvtId) return;

    await putResourceDates('stock_movements', 'stock_mvt', {
        id: mvtId,
        ...stockMvtPayload.prestashop.stock_mvt
    });
}

async function putResourceDates(resourceName, entityName, payload) {
    const builder = new XMLBuilder({ format: true, attributeNamePrefix: '@_', ignoreAttributes: false });
    const container = {
        prestashop: {
            '@_xmlns:xlink': 'http://www.w3.org/1999/xlink',
            [entityName]: payload
        }
    };
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${builder.build(container)}`;
    await api.put(`/${resourceName}/${payload.id}`, xml, {
        headers: { 'Content-Type': 'application/xml' }
    });
}

async function syncCartDates(cartId, cartPayload, dateAdd) {
    cartPayload.id = cartId;
    cartPayload.date_add = dateAdd;
    cartPayload.date_upd = dateAdd;
    await putResourceDates('carts', 'cart', cartPayload);
}

async function syncOrderRelatedDates(orderId, dateAdd) {
    // 1. Récupération complète de la commande
    const orderGetResponse = await api.get(`/orders/${orderId}`);
    const rawOrder = parser.parse(orderGetResponse.data)?.prestashop?.order;
    
    let orderReference = '';

    if (rawOrder) {
        // Sauvegarde de la référence pour l'étape des paiements plus bas
        orderReference = rawOrder.reference || '';

        // Nettoyage strict pour éviter les erreurs de parsing XML
        const cleanedOrder = {
            id: rawOrder.id,
            id_address_delivery: typeof rawOrder.id_address_delivery === 'object' ? rawOrder.id_address_delivery['#text'] : rawOrder.id_address_delivery,
            id_address_invoice: typeof rawOrder.id_address_invoice === 'object' ? rawOrder.id_address_invoice['#text'] : rawOrder.id_address_invoice,
            id_cart: typeof rawOrder.id_cart === 'object' ? rawOrder.id_cart['#text'] : rawOrder.id_cart,
            id_currency: typeof rawOrder.id_currency === 'object' ? rawOrder.id_currency['#text'] : rawOrder.id_currency,
            id_lang: typeof rawOrder.id_lang === 'object' ? rawOrder.id_lang['#text'] : rawOrder.id_lang,
            id_customer: typeof rawOrder.id_customer === 'object' ? rawOrder.id_customer['#text'] : rawOrder.id_customer,
            id_carrier: typeof rawOrder.id_carrier === 'object' ? rawOrder.id_carrier['#text'] : rawOrder.id_carrier,
            current_state: typeof rawOrder.current_state === 'object' ? rawOrder.current_state['#text'] : rawOrder.current_state,
            module: rawOrder.module,
            invoice_number: rawOrder.invoice_number,
            invoice_date: rawOrder.invoice_date,
            delivery_number: rawOrder.delivery_number,
            delivery_date: rawOrder.delivery_date,
            valid: rawOrder.valid,
            shipping_number: typeof rawOrder.shipping_number === 'object' ? (rawOrder.shipping_number['#text'] || '') : (rawOrder.shipping_number || ''),
            note: rawOrder.note || '',
            id_shop_group: rawOrder.id_shop_group,
            id_shop: rawOrder.id_shop,
            secure_key: rawOrder.secure_key,
            payment: rawOrder.payment,
            recyclable: rawOrder.recyclable,
            gift: rawOrder.gift,
            gift_message: rawOrder.gift_message || '',
            mobile_theme: rawOrder.mobile_theme,
            total_discounts: rawOrder.total_discounts,
            total_discounts_tax_incl: rawOrder.total_discounts_tax_incl,
            total_discounts_tax_excl: rawOrder.total_discounts_tax_excl,
            total_paid: rawOrder.total_paid,
            total_paid_tax_incl: rawOrder.total_paid_tax_incl,
            total_paid_tax_excl: rawOrder.total_paid_tax_excl,
            total_paid_real: rawOrder.total_paid_real,
            total_products: rawOrder.total_products,
            total_products_wt: rawOrder.total_products_wt,
            total_shipping: rawOrder.total_shipping,
            total_shipping_tax_incl: rawOrder.total_shipping_tax_incl,
            total_shipping_tax_excl: rawOrder.total_shipping_tax_excl,
            carrier_tax_rate: rawOrder.carrier_tax_rate,
            total_wrapping: rawOrder.total_wrapping,
            total_wrapping_tax_incl: rawOrder.total_wrapping_tax_incl,
            total_wrapping_tax_excl: rawOrder.total_wrapping_tax_excl,
            round_mode: rawOrder.round_mode,
            round_type: rawOrder.round_type,
            conversion_rate: rawOrder.conversion_rate,
            reference: rawOrder.reference,
            // Injection des dates du CSV
            date_add: dateAdd,
            date_upd: dateAdd
        };
        
        // Exécution du PUT propre
        await putResourceDates('orders', 'order', cleanedOrder);
    }

    // 2-5. Récupération parallèle de toutes les données liées
    const [historiesResponse, carriersResponse, paymentsResponse, invoicesResponse] = await Promise.all([
        api.get('/order_histories', { params: { 'filter[id_order]': orderId, display: 'full' } }),
        api.get('/order_carriers', { params: { 'filter[id_order]': orderId, display: 'full' } }),
        orderReference
            ? api.get('/order_payments', { params: { 'filter[order_reference]': orderReference, display: 'full' } })
            : Promise.resolve(null),
        api.get('/order_invoices', { params: { 'filter[id_order]': orderId, display: 'full' } })
    ]);

    // 2. Historique des États (Order History)
    const histories = listFromPrestaShop(
        parser.parse(historiesResponse.data)?.prestashop?.order_histories?.order_history
    );
    for (const history of histories) {
        if (!history?.id) continue;
        await putResourceDates('order_histories', 'order_history', {
            id: history.id,
            id_order: orderId,
            id_order_state: history.id_order_state,
            id_employee: history.id_employee ?? 0,
            date_add: dateAdd
        });
    }

    // 3. Transporteurs de la commande (Order Carriers)
    const carriers = listFromPrestaShop(
        parser.parse(carriersResponse.data)?.prestashop?.order_carriers?.order_carrier
    );
    for (const carrier of carriers) {
        if (!carrier?.id) continue;
        await putResourceDates('order_carriers', 'order_carrier', {
            id: carrier.id,
            id_order: orderId,
            id_carrier: carrier.id_carrier,
            weight: carrier.weight ?? 0,
            shipping_cost_tax_excl: carrier.shipping_cost_tax_excl ?? 0,
            shipping_cost_tax_incl: carrier.shipping_cost_tax_incl ?? 0,
            date_add: dateAdd
        });
    }

    // 4. Paiements de la commande (Order Payments)
    if (paymentsResponse) {
        const payments = listFromPrestaShop(
            parser.parse(paymentsResponse.data)?.prestashop?.order_payments?.order_payment
        );
        for (const payment of payments) {
            if (!payment?.id) continue;
            await putResourceDates('order_payments', 'order_payment', {
                id: payment.id,
                order_reference: orderReference,
                id_currency: payment.id_currency,
                amount: payment.amount,
                payment_method: payment.payment_method,
                transaction_id: payment.transaction_id || '',
                date_add: dateAdd
            });
        }
    }

    // 5. Factures de la commande (Order Invoices)
    const invoices = listFromPrestaShop(
        parser.parse(invoicesResponse.data)?.prestashop?.order_invoices?.order_invoice
    );
    for (const invoice of invoices) {
        if (!invoice?.id) continue;
        await putResourceDates('order_invoices', 'order_invoice', {
            id: invoice.id,
            id_order: orderId,
            number: invoice.number,
            delivery_number: invoice.delivery_number ?? 0,
            delivery_date: invoice.delivery_date || '0000-00-00 00:00:00',
            total_discount_tax_excl: invoice.total_discount_tax_excl ?? 0,
            total_discount_tax_incl: invoice.total_discount_tax_incl ?? 0,
            total_paid_tax_excl: invoice.total_paid_tax_excl ?? 0,
            total_paid_tax_incl: invoice.total_paid_tax_incl ?? 0,
            total_products: invoice.total_products ?? 0,
            total_products_wt: invoice.total_products_wt ?? 0,
            total_shipping_tax_excl: invoice.total_shipping_tax_excl ?? 0,
            total_shipping_tax_incl: invoice.total_shipping_tax_incl ?? 0,
            shipping_tax_computation_method: invoice.shipping_tax_computation_method ?? 0,
            total_wrapping_tax_excl: invoice.total_wrapping_tax_excl ?? 0,
            total_wrapping_tax_incl: invoice.total_wrapping_tax_incl ?? 0,
            note: invoice.note || '',
            date_add: dateAdd
        });
    }
}

async function applyCsvDates(cartId, orderId, cartPayload, dateAdd) {
    try {
        await syncCartDates(cartId, cartPayload, dateAdd);
    } catch (err) {
        console.warn('Mise a jour dates panier echouee:', err);
    }

    if (orderId) {
        try {
            await syncOrderRelatedDates(orderId, dateAdd);
        } catch (err) {
            console.warn('Mise a jour dates liees commande echouee:', err);
        }
    }
}

async function importCommandes() {
    warning.value = null;
    error.value = null;
    results.value = [];
    done.value = 0;
    total.value = 0;

    const file = fileRef.value?.files?.[0];
    if (!file) {
        warning.value = 'Choisissez un fichier CSV.';
        return false;
    }

    loading.value = true;

    try {
        const text = await readFileAsText(file);
        const rows = parseCsv(text, separator.value);
        if (rows.length < 2) {
            warning.value = 'Fichier CSV vide ou invalide.';
            return false;
        }

        const headers = rows[0];
        const dataRows = rows.slice(1);

        const validation = validateCommandeCsv(headers, dataRows);
        if (!validation.ok) {
            await failImport(validation.message);
            return false;
        }

        const idxDate = findIndex(headers, ['date']);
        const idxNom = findIndex(headers, ['nom']);
        const idxEmail = findIndex(headers, ['email']);
        const idxPwd = findIndex(headers, ['pwd']);
        const idxAdresse = findIndex(headers, ['adresse']);
        const idxAchat = findIndex(headers, ['achat']);
        const idxEtat = findIndex(headers, ['etat']);

        total.value = dataRows.length;

        // Pré-chargement de toutes les données de référence en parallèle
        await Promise.all([loadOptionValues(), loadOrderStates()]);

        // Pré-chargement batch des produits par références uniques extraites des achats
        const allRefs = new Set();
        dataRows.forEach(row => {
            parseAchat(row[idxAchat] || '').forEach(item => allRefs.add(item.reference));
        });
        await Promise.all([...allRefs].map(ref => loadProductByReference(ref)));

        // Pré-chargement batch des taux de taxe par groupe unique
        const uniqueTaxGroups = [...new Set(
            [...allRefs].map(ref => {
                const p = productCache.value[ref];
                if (!p) return null;
                return (typeof p.id_tax_rules_group === 'object') ? (p.id_tax_rules_group['#text'] || p.id_tax_rules_group.id) : p.id_tax_rules_group;
            }).filter(Boolean)
        )];
        await Promise.all(uniqueTaxGroups.map(g => getTaxRateForGroup(g)));

        // Pré-chargement batch des combinaisons par produit unique
        const uniqueProductIds = [...new Set(
            [...allRefs].map(ref => productCache.value[ref]?.id).filter(Boolean)
        )];
        await Promise.all(uniqueProductIds.map(pid => {
            if (!combinationCache.value[pid]) {
                return api.get('/combinations', {
                    params: { 'filter[id_product]': pid, display: 'full' }
                }).then(resp => {
                    const jsonObj = parser.parse(resp.data);
                    const data = jsonObj?.prestashop?.combinations?.combination;
                    combinationCache.value[pid] = Array.isArray(data) ? data : data ? [data] : [];
                });
            }
        }));

        const limit = pLimit(3);
        const resultsBuffer = new Array(dataRows.length);
        let completed = 0;

        const tasks = dataRows.map((row, index) => limit(async () => {
            const dateCsv = row[idxDate] || '';
            const nom = row[idxNom] || '';
            const email = row[idxEmail] || '';
            const pwd = row[idxPwd] || '';
            const adresse = row[idxAdresse] || '';
            const achatRaw = row[idxAchat] || '';
            const etat = row[idxEtat] || '';
            const rowInfo = { line: index + 2, email, status: 'ok', message: 'OK' };

            const finalizeRow = () => {
                resultsBuffer[index] = rowInfo;
                done.value = ++completed;
            };

            if (!email || !nom || !adresse || !achatRaw) {
                rowInfo.status = 'error';
                rowInfo.message = 'Champs obligatoires manquants.';
                finalizeRow();
                return;
            }

            const dateAdd = normalizeDateTime(dateCsv);
            if (!dateAdd) {
                rowInfo.status = 'error';
                rowInfo.message = 'Date invalide.';
                finalizeRow();
                return;
            }

            const customer = await ensureCustomer(nom, email, pwd);
            if (!customer) {
                rowInfo.status = 'error';
                rowInfo.message = 'Impossible de creer le client.';
                finalizeRow();
                return;
            }

            const addressId = await ensureAddress(customer.id, nom, nom || 'Client', adresse);
            if (!addressId) {
                rowInfo.status = 'error';
                rowInfo.message = 'Impossible de creer l\'adresse.';
                finalizeRow();
                return;
            }

            const items = parseAchat(achatRaw);
            if (items.length === 0) {
                rowInfo.status = 'error';
                rowInfo.message = 'Achat invalide.';
                finalizeRow();
                return;
            }

            const cartRows = [];
            const movementRows = [];
            const rowIndexByKey = new Map();
            const movementIndexByKey = new Map();
            let totalProductsHt = 0;
            let totalProductsTtc = 0;

            let invalidLine = false;
            for (let j = 0; j < items.length; j++) {
                const item = items[j];
                const product = await loadProductByReference(item.reference);
                if (!product) {
                    rowInfo.status = 'error';
                    rowInfo.message = `Produit introuvable: ${item.reference}`;
                    invalidLine = true;
                    break;
                }

                let combo = null;
                if (item.karazany) {
                    combo = await getCombinationByValue(product.id, item.karazany);
                    if (!combo) {
                        rowInfo.status = 'error';
                        rowInfo.message = `Declinaison introuvable: ${item.reference} ${item.karazany}`;
                        invalidLine = true;
                        break;
                    }
                }

                const taxRate = await getTaxRateForGroup(product.id_tax_rules_group['#text']);
                const unitHt = product.price_ht + (combo ? combo.impact_ht : 0);
                const unitTtc = unitHt * (1 + taxRate / 100);

                const comboId = combo ? combo.id : 0;
                const rowKey = `${product.id}-${comboId}`;

                if (rowIndexByKey.has(rowKey)) {
                    const rowIndex = rowIndexByKey.get(rowKey);
                    cartRows[rowIndex].quantity += item.quantity;
                } else {
                    rowIndexByKey.set(rowKey, cartRows.length);
                    cartRows.push({
                        id_product: product.id,
                        id_product_attribute: comboId,
                        id_address_delivery: addressId,
                        quantity: item.quantity
                    });
                }

                if (movementIndexByKey.has(rowKey)) {
                    const moveIndex = movementIndexByKey.get(rowKey);
                    movementRows[moveIndex].quantity += item.quantity;
                } else {
                    movementIndexByKey.set(rowKey, movementRows.length);
                    movementRows.push({
                        product,
                        combinationId: comboId,
                        quantity: item.quantity
                    });
                }

                totalProductsHt += unitHt * item.quantity;
                totalProductsTtc += unitTtc * item.quantity;
            }

            if (invalidLine) {
                finalizeRow();
                return;
            }

            const cartPayload = {
                id_customer: customer.id,
                id_address_delivery: addressId,
                id_address_invoice: addressId,
                id_currency: defaultCurrencyId,
                id_lang: defaultLangId,
                id_carrier: defaultCarrierId,
                id_shop: defaultShopId,
                id_shop_group: defaultShopGroupId,
                secure_key: customer.secure_key,
                rows: cartRows
            };

            const cartXml = buildCartXml(cartPayload);

            const cartResponse = await api.post('/carts', cartXml, {
                headers: { 'Content-Type': 'application/xml' }
            });

            let cartId = null;
            const cartLocation = cartResponse?.headers?.location || cartResponse?.headers?.Location;
            if (cartLocation) {
                const match = String(cartLocation).match(/\/(\d+)(?:\?.*)?$/);
                if (match) cartId = match[1];
            }
            if (!cartId && typeof cartResponse.data === 'string' && cartResponse.data.includes('<prestashop')) {
                const cartObj = parser.parse(cartResponse.data);
                cartId = cartObj?.prestashop?.cart?.id || null;
            }

            if (!cartId) {
                rowInfo.status = 'error';
                rowInfo.message = 'Creation panier echouee.';
                finalizeRow();
                return;
            }

            // --- CAS PARTICULIER EXPLICITE : ÉTAT VIDE -> SEULEMENT LE PANIER ---
            if (etat == null || etat === '') {
                try {
                    await syncCartDates(cartId, cartPayload, dateAdd);
                } catch (cartDateErr) {
                    console.warn('Mise a jour dates panier seule echouee:', cartDateErr);
                }
                rowInfo.status = 'warning';
                rowInfo.message = 'Etat de la commande non defini, statut par defaut applique.';
                finalizeRow();
                return;
            }

            const numericState = parseInt(String(etat).trim(), 10);
            const orderStateId = Number.isNaN(numericState) ? await getOrderStateId(etat) : numericState;
            const paymentInfo = getPaymentInfo(etat);

            const orderXml = buildOrderXml({
                id_cart: cartId,
                id_customer: customer.id,
                id_address_delivery: addressId,
                id_address_invoice: addressId,
                id_currency: defaultCurrencyId,
                id_lang: defaultLangId,
                id_carrier: defaultCarrierId,
                module: paymentInfo.module,
                payment: paymentInfo.payment,
                total_paid: totalProductsTtc.toFixed(6),
                total_paid_tax_incl: totalProductsTtc.toFixed(6),
                total_paid_tax_excl: totalProductsHt.toFixed(6),
                total_paid_real: '0.000000',
                total_products: totalProductsHt.toFixed(6),
                total_products_wt: totalProductsTtc.toFixed(6),
                total_shipping: 0,
                total_shipping_tax_incl: 0,
                total_shipping_tax_excl: 0,
                total_discounts: 0,
                total_discounts_tax_incl: 0,
                total_discounts_tax_excl: 0,
                conversion_rate: 1,
                current_state: orderStateId || 0
            });

            const orderResponse = await api.post('/orders', orderXml, {
                headers: { 'Content-Type': 'application/xml' }
            });

            let orderId = null;
            const orderLocation = orderResponse?.headers?.location || orderResponse?.headers?.Location;
            if (orderLocation) {
                const match = String(orderLocation).match(/\/(\d+)(?:\?.*)?$/);
                if (match) orderId = match[1];
            }
            if (!orderId && typeof orderResponse.data === 'string' && orderResponse.data.includes('<prestashop')) {
                const orderObj = parser.parse(orderResponse.data);
                orderId = orderObj?.prestashop?.order?.id || null;
            }

            if (!orderId) {
                rowInfo.status = 'error';
                rowInfo.message = 'Creation commande echouee.';
                finalizeRow();
                return;
            }

            if (orderStateId === 4 || orderStateId === 5) {
                for (const move of movementRows) {
                    try {
                        await addStockMovement(move.product, move.combinationId, move.quantity, dateAdd);
                    } catch (mvtErr) {
                        console.warn('Creation mouvement de stock echouee:', mvtErr);
                    }
                }
            } else if (orderStateId === 6) {
                for (const move of movementRows) {
                    try {
                        await addStockMovement(move.product, move.combinationId, move.quantity, dateAdd, { sign: -1, reasonId: 2 });
                        await addStockMovement(move.product, move.combinationId, move.quantity, dateAdd, { sign: 1, reasonId: 1 });
                    } catch (mvtErr) {
                        console.warn('Creation mouvement de stock echouee:', mvtErr);
                    }
                }
            }

            if (totalProductsTtc > 0) {
                try {
                    const orderPaymentXml = buildOrderPaymentXml({
                        order_reference: '',
                        id_order: orderId,
                        id_currency: defaultCurrencyId,
                        amount: totalProductsTtc.toFixed(6),
                        payment_method: paymentInfo.payment,
                        transaction_id: '',
                        date_add: dateAdd
                    });
                    await api.post('/order_payments', orderPaymentXml, {
                        headers: { 'Content-Type': 'application/xml' }
                    });
                } catch (payErr) {
                    console.warn('Creation paiement order_payments echouee:', payErr);
                }
            }

            if (orderStateId) {
                try {
                    const historyXml = buildOrderHistoryXml({
                        id_order: orderId,
                        id_order_state: orderStateId,
                        date_add: dateAdd,
                        id_employee: 0
                    });
                    await api.post('/order_histories?sendemail=0', historyXml, {
                        headers: { 'Content-Type': 'application/xml' }
                    });
                } catch (histErr) {
                    console.warn('Creation historique order_histories echouee:', histErr);
                }
            }

            // Exécution finale et sécurisée des modifications de dates par PUT
            await applyCsvDates(cartId, orderId, cartPayload, dateAdd);

            finalizeRow();
        }));

        await Promise.all(tasks);
        results.value = resultsBuffer.filter(Boolean);

        if (hasResultErrors(results.value)) {
            await failImport('Import commandes : erreurs detectees.');
            return false;
        }

        return true;
    } catch (err) {
        if (err && err.response) {
            await failImport(`Erreur lors de l'import. Status ${err.response.status}: ${JSON.stringify(err.response.data)}`);
            console.error('importCommandes error response:', err.response.status, err.response.data);
        } else {
            await failImport('Erreur lors de l\'import. ' + (err && err.message ? err.message : err));
            console.error(err);
        }
        return false;
    } finally {
        loading.value = false;
    }
}

watch(runSignal, async (newValue, oldValue) => {
    if (newValue === oldValue) return;
    if (!newValue) return;
    if (isRunning.value) return;

    isRunning.value = true;
    let success = false;
    try {
        success = await importCommandes();
    } finally {
        isRunning.value = false;
        emit('done', success);
    }
});
</script>

<template>
    <div>
        <h2>Fichier 3 - Commandes</h2>

        <input ref="fileRef" type="file" name="csv_file" id="csv_file" accept=".csv">

        <select v-model="separator" name="separateur">
            <option value=",">,</option>
            <option value=";">;</option>
        </select>

        <Loading v-if="loading" message="Import en cours..." />
        <Warning v-if="warning" :warning="warning" />
        <Error v-if="error" :error="error" />

        <p v-if="total">{{ done }} / {{ total }} lignes traitees</p>

        <table v-if="results.length" border="1">
            <thead>
                <tr>
                    <th>Ligne</th>
                    <th>Email</th>
                    <th>Statut</th>
                    <th>Message</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="(r, idx) in results" :key="idx">
                    <td>{{ r.line }}</td>
                    <td>{{ r.email }}</td>
                    <td>{{ r.status }}</td>
                    <td>{{ r.message }}</td>
                </tr>
            </tbody>
        </table>
    </div>
</template>