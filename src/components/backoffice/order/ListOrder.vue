<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { XMLParser } from 'fast-xml-parser';
import Loading from '@/components/inc/Loading.vue';
import Error from '@/components/inc/Error.vue';
import Warning from '@/components/inc/Warning.vue';
import DuplicateOrder from '@/components/backoffice/order/DuplicateOrder.vue';

const customer_session = ref(JSON.parse(localStorage.getItem('customer_session')));
const orders = ref([]);
const loading = ref(false);
const error = ref(null);
const warning = ref(null);
const showDuplicate = ref(false);
const duplicateTarget = ref(null);

const cartIn = ref([]);

const direction = ref(1);

const parser = new XMLParser({
});
const api = axios.create({
    baseURL: '/api',
    headers: {
        'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':'),
        'Content-Type': 'application/xml' // Obligatoire pour envoyer du XML lors du PUT
    }
});

function trie(champ) {
    // À chaque clic, on bascule entre 1 et -1
    direction.value = direction.value * -1;

    orders.value.sort((a, b) => {
        let valA = a[champ];
        let valB = b[champ];

        // Gestion spécifique si on trie par ID (pour éviter le tri textuel "Panier-X")
        if (champ === 'id') {
            // On extrait les chiffres pour trier correctement numériquement
            valA = parseInt(String(valA).replace(/\D/g, ''), 10) || 0;
            valB = parseInt(String(valB).replace(/\D/g, ''), 10) || 0;
        }

        // Conversion en nombres pour le montant total
        if (champ === 'total_paid_tax_incl') {
            valA = parseFloat(valA) || 0;
            valB = parseFloat(valB) || 0;
        }

        // On compare les deux valeurs
        if (valA < valB) {
            return -1 * direction.value;
        }
        if (valA > valB) {
            return 1 * direction.value;
        }
        return 0;
    });
}

const fetchOrders = async () => {
    loading.value = true;
    error.value = null;
    warning.value = null;

    try {
        const response = await api.get('/orders', {
            params: { 'display': 'full' }
        });

        const jsonObj = parser.parse(response.data);
        const rawData = jsonObj?.prestashop?.orders?.order;
        const data = Array.isArray(rawData) ? rawData : rawData ? [rawData] : [];

        const enrichedOrders = [];

        for (const order of data) {
            cartIn.value.push(order.id_cart);

            // On extrait proprement l'ID de l'état actuel
            const currentStateId = typeof order.current_state === 'object' ? order.current_state['#text'] : order.current_state;
            order.current_state = currentStateId; // On stocke l'ID propre pour le select

            try {
                // Récupération du vrai libellé textuel de l'état
                const stateResponse = await api.get(`/order_states/${currentStateId}`);
                const stateJson = parser.parse(stateResponse.data);

                const stateName = stateJson?.prestashop?.order_state?.name?.language;

                // Extraction sécurisée du texte selon la structure XML de PrestaShop
                let label = 'État inconnu';
                if (Array.isArray(stateName)) {
                    label = typeof stateName[0] === 'object' ? stateName[0]['#text'] : stateName[0];
                } else if (stateName) {
                    label = typeof stateName === 'object' ? stateName['#text'] : stateName;
                }

                order.status_label = label;
            } catch (e) {
                order.status_label = "Erreur état";
            }
            enrichedOrders.push(order);
        }

        orders.value = enrichedOrders;
        if (orders.value.length === 0) {
            warning.value = "Vous n'avez pas encore passé de commande.";
        }

        await fectCarts();
    } catch (err) {
        error.value = "Erreur lors de la récupération de vos commandes.";
        console.error("Erreur lors de la récupération des commandes:", err);
    } finally {
        loading.value = false;
    }
};

const fectCarts = async () => {
    loading.value = true;

    try {
        const response = await api.get('/carts', {
            params: { 'display': 'full' }
        });

        const jsonObj = parser.parse(response.data);
        const rawData = jsonObj?.prestashop?.carts?.cart;
        const data = Array.isArray(rawData) ? rawData : rawData ? [rawData] : [];

        for (const cart of data) {
            if (!cartIn.value.includes(Number(cart.id))) {

                const panierCommande = {
                    id: "Panier-" + cart.id, // Identifiable grâce au préfixe "Panier-"
                    id_customer: cart.id_customer,
                    reference: 'EN COURS',
                    date_add: cart.date_add,
                    total_paid_tax_incl: 0,
                    status_label: "Dans le panier", // Vrai nom pour les paniers
                    is_cart: true // Petit indicateur pour savoir que c'est un panier
                };

                orders.value.push(panierCommande);
            }
        }

        if (orders.value.length === 0) {
            warning.value = "Aucune activité trouvée.";
        }
    } catch (err) {
        error.value = "Erreur lors de la récupération des paniers.";
        console.error("Erreur:", err);
    } finally {
        loading.value = false;
    }
};

const buildOrderStateUpdateXml = (orderId, stateId, dateAdd) => {
    return `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
  <order_state_update>
    <id_order>${orderId}</id_order>
    <id_order_state>${stateId}</id_order_state>
    <date_add>${dateAdd}</date_add>
  </order_state_update>
</prestashop>`;
};

const getOrderStateLabel = async (stateId) => {
    try {
        const stateResponse = await api.get(`/order_states/${stateId}`);
        const stateJson = parser.parse(stateResponse.data);
        const stateName = stateJson?.prestashop?.order_state?.name?.language;

        if (Array.isArray(stateName)) {
            return typeof stateName[0] === 'object' ? stateName[0]['#text'] : stateName[0];
        }
        if (stateName) {
            return typeof stateName === 'object' ? stateName['#text'] : stateName;
        }
        return 'État inconnu';
    } catch (err) {
        console.error('Erreur chargement etat:', err);
        return 'Erreur état';
    }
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

const normalizeDateTime = (value) => {
    if (!value) return '';
    const trimmed = String(value).trim();
    if (trimmed.includes(' ')) return trimmed;
    return `${trimmed} 00:00:00`;
};

const extractId = (value) => {
    if (value == null) return '';
    if (typeof value === 'object') {
        return String(value['#text'] || value.id || '');
    }
    return String(value);
};

const cartResponseXml = (cart, addressId) => {
    const rows = Array.isArray(cart?.associations?.cart_rows?.cart_row)
        ? cart.associations.cart_rows.cart_row
        : cart?.associations?.cart_rows?.cart_row
            ? [cart.associations.cart_rows.cart_row]
            : [];

    const cartRowsXml = rows.map((row) => {
        const idProduct = extractId(row.id_product);
        const idProductAttribute = extractId(row.id_product_attribute);
        const idAddressDelivery = extractId(row.id_address_delivery);
        const quantity = extractId(row.quantity);
        return `        <cart_row>
          <id_product>${idProduct}</id_product>
          <id_product_attribute>${idProductAttribute || 0}</id_product_attribute>
          <id_address_delivery>${idAddressDelivery || addressId}</id_address_delivery>
          <quantity>${quantity || 0}</quantity>
        </cart_row>`;
    }).join('\n');

    const idCustomer = extractId(cart.id_customer);
    const idCurrency = extractId(cart.id_currency);
    const idLang = extractId(cart.id_lang);
    const idShopGroup = extractId(cart.id_shop_group || 1);
    const idShop = extractId(cart.id_shop || 1);

    return `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
  <cart>
    <id>${cart.id}</id>
        <id_customer>${idCustomer}</id_customer>
    <id_address_delivery>${addressId}</id_address_delivery>
    <id_address_invoice>${addressId}</id_address_invoice>
        <id_currency>${idCurrency}</id_currency>
        <id_lang>${idLang}</id_lang>
        <id_shop_group>${idShopGroup || 1}</id_shop_group>
        <id_shop>${idShop || 1}</id_shop>
    <secure_key>${cart.secure_key || ''}</secure_key>
    <associations>
      <cart_rows>
${cartRowsXml}
      </cart_rows>
    </associations>
  </cart>
</prestashop>`;
};

const ensureCartAddress = async (cart) => {
    const idDelivery = extractId(cart.id_address_delivery) || '0';
    const idInvoice = extractId(cart.id_address_invoice) || '0';
    if (idDelivery !== '0' && idInvoice !== '0') {
        return { idDelivery, idInvoice };
    }

    const customerId = extractId(cart.id_customer) || '0';
    const customerRes = await api.get(`/customers/${customerId}`);
    const customer = parser.parse(customerRes.data)?.prestashop?.customer;

    const addressXml = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
  <address>
    <id_customer>${customerId}</id_customer>
    <alias>Adresse panier auto</alias>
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
    if (!newId) {
        return { idDelivery: '0', idInvoice: '0' };
    }

    const cartUpdateXml = cartResponseXml(cart, newId);
    await api.put(`/carts/${cart.id}`, cartUpdateXml, {
        headers: { 'Content-Type': 'application/xml' }
    });

    return { idDelivery: String(newId), idInvoice: String(newId) };
};

const createOrderFromCart = async (cartId) => {
    const cartResponse = await api.get(`/carts/${cartId}`, { params: { display: 'full' } });
    const cart = parser.parse(cartResponse.data)?.prestashop?.cart;
    if (!cart) return null;

    const resolvedAddress = await ensureCartAddress(cart);
    const idCustomer = extractId(cart.id_customer);
    const idCurrency = extractId(cart.id_currency);
    const idLang = extractId(cart.id_lang);
    const idCarrier = extractId(cart.id_carrier) || 1;
    const totalPaid = extractId(cart.total_paid_tax_incl || cart.total_paid || 0);
    const totalPaidExcl = extractId(cart.total_paid_tax_excl || cart.total_paid || 0);
    const totalProducts = extractId(cart.total_products || 0);
    const totalProductsWt = extractId(cart.total_products_wt || 0);
    const totalShipping = extractId(cart.total_shipping || 0);
    const totalShippingIncl = extractId(cart.total_shipping_tax_incl || cart.total_shipping || 0);
    const totalShippingExcl = extractId(cart.total_shipping_tax_excl || cart.total_shipping || 0);

    const orderXml = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
  <order>
    <id_cart>${cart.id}</id_cart>
        <id_customer>${idCustomer}</id_customer>
    <id_address_delivery>${resolvedAddress.idDelivery}</id_address_delivery>
    <id_address_invoice>${resolvedAddress.idInvoice}</id_address_invoice>
        <id_currency>${idCurrency}</id_currency>
        <id_lang>${idLang}</id_lang>
        <id_carrier>${idCarrier}</id_carrier>
    <module>ps_checkpayment</module>
    <payment>Paiement</payment>
        <total_paid>${totalPaid}</total_paid>
        <total_paid_tax_incl>${totalPaid}</total_paid_tax_incl>
        <total_paid_tax_excl>${totalPaidExcl}</total_paid_tax_excl>
    <total_paid_real>0.000000</total_paid_real>
        <total_products>${totalProducts}</total_products>
        <total_products_wt>${totalProductsWt}</total_products_wt>
        <total_shipping>${totalShipping}</total_shipping>
        <total_shipping_tax_incl>${totalShippingIncl}</total_shipping_tax_incl>
        <total_shipping_tax_excl>${totalShippingExcl}</total_shipping_tax_excl>
    <conversion_rate>1</conversion_rate>
    <current_state>2</current_state>
  </order>
</prestashop>`;

    const createResponse = await api.post('/orders', orderXml, {
        headers: { 'Content-Type': 'application/xml' }
    });

    const orderId = getOrderIdFromResponse(createResponse);
    return orderId ? { id: orderId, date_add: cart.date_add } : null;
};

const modifierEtatCommande = async (order, evenement) => {
    const nouvelEtatId = evenement.target.value;
    if (!nouvelEtatId) return;

    if (String(order.current_state) === '6') {
        warning.value = 'Commande annulee: modification interdite.';
        evenement.target.value = '';
        return;
    }

    loading.value = true;
    error.value = null;

    try {
        let orderId = order.id;
        let dateAdd = order.date_add || '';

        if (order.is_cart) {
            const created = await createOrderFromCart(order.id.replace('Panier-', ''));
            if (!created?.id) {
                throw new Error('Creation commande depuis panier echouee');
            }
            orderId = created.id;
            dateAdd = created.date_add || dateAdd;
            order.is_cart = false;
        }

        const dateValue = normalizeDateTime(dateAdd || new Date().toISOString().slice(0, 10));
        const xml = buildOrderStateUpdateXml(orderId, nouvelEtatId, dateValue);
        await api.post('/order_state_update', xml, {
            headers: { 'Content-Type': 'application/xml' }
        });

        const nouveauLabel = await getOrderStateLabel(nouvelEtatId);
        order.current_state = parseInt(nouvelEtatId, 10);
        order.status_label = nouveauLabel;
        order.id = orderId;

        alert(`Commande #${order.id} mise à jour vers : ${nouveauLabel}`);
    } catch (err) {
        error.value = "Erreur lors de la modification du statut sur l'api.";
        console.error(err);
    } finally {
        loading.value = false;
        evenement.target.value = "";
    }
};

const openDuplicate = (order) => {
    if (!order || order.is_cart) {
        warning.value = 'Duplication impossible pour un panier.';
        return;
    }
    duplicateTarget.value = order;
    showDuplicate.value = true;
};

const closeDuplicate = () => {
    showDuplicate.value = false;
    duplicateTarget.value = null;
};

const handleDuplicateDone = () => {
    closeDuplicate();
    fetchOrders();
};

onMounted(fetchOrders);
</script>

<template>
    <div class="orders-container">
        <h3>Mes Commandes et Paniers</h3>

        <Loading v-if="loading" message="Chargement des commandes" />
        <Error v-else-if="error" :error="error" />
        <Warning v-else-if="warning" :warning="warning" />

        <div v-else-if="orders.length === 0">
            <p>Vous n'avez pas encore passé de commande ou de panier.</p>
        </div>

        <table v-else class="orders-table">
            <thead>
                <tr>
                    <th @click="trie('id')" style="cursor: pointer;">
                        Référence <span v-if="direction === 1">▲</span><span v-else>▼</span>
                    </th>
                    <th @click="trie('id_customer')" style="cursor: pointer;">customer</th>
                    <th @click="trie('date_add')" style="cursor: pointer;">Date</th>
                    <th @click="trie('total_paid_tax_incl')" style="cursor: pointer;">Total</th>
                    <th @click="trie('status_label')" style="cursor: pointer;">État Actuel</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody v-if="!showDuplicate" >
                <tr v-for="order in orders" :key="order.id">
                    <td>#{{ order.id }} - {{ order.reference }}</td>
                    <td>{{ order.id_customer }}</td>
                    <td>{{ new Date(order.date_add).toLocaleDateString() }}</td>
                    <td>{{ parseFloat(order.total_paid_tax_incl).toFixed(2) }} €</td>
                    <td>
                        <span class="status-badge">
                            {{ order.status_label }}
                        </span>
                    </td>
                    <td>
                        <select value="" @change="modifierEtatCommande(order, $event)"
                            :disabled="String(order.current_state) === '6'">
                            <option value="" disabled selected>-- Modifier l'état --</option>
                            <option value="2">Paiement effectue</option>
                            <option value="5">Livree</option>
                            <option value="6">Annulee</option>
                        </select>
                        <button @click="modifierEtatCommande(order, { target: { value: '6' } })"
                            :disabled="String(order.current_state) === '6'">
                            Annulée
                        </button>

                        <!-- Bouton pour Livrer (Valeur 5) -->
                        <button @click="modifierEtatCommande(order, { target: { value: '5' } })"
                            :disabled="String(order.current_state) === '6'">
                            Livrée
                        </button>

                        <button @click="openDuplicate(order)" :disabled="order.is_cart">
                            Dupliquer
                        </button>
                    </td>
                </tr>
            </tbody>
        </table>

        <DuplicateOrder
            v-if="showDuplicate"
            :order="duplicateTarget"
            @close="closeDuplicate"
            @done="handleDuplicateDone"
        />
    </div>
</template>