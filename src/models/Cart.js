// src/models/Cart.js
import { api, parser, builder, extractValue } from '../api.js';
import {
    getCustomerSession,
    getStoredCart,
    saveStoredCart,
    removeStoredCart
} from '../utils/frontStorage.js';

// Importations des modèles nécessaires pour le référencement objet
import { Customer } from './Customer.js';
import { Currency } from './Currency.js';
import { Address } from './Address.js';
import { Product } from './Product.js';
import { Combination } from './Combination.js';
import { CartRow } from './CartRow.js';

export class Cart {
    id;

    // 🎯 Référencements sous forme d'instances d'objets (et non d'IDs bruts)
    addressDelivery;
    addressInvoice;
    currency;
    customer;

    idGuest;
    idLang;
    idShopGroup;
    idShop;
    idCarrier;

    recyclable;
    gift;
    giftMessage;
    mobileTheme;
    deliveryOption;
    secureKey;
    allowSeparatedPackage;
    dateAdd;
    dateUpd;

    // Contienra un tableau d'objets réels configurés via la classe interne ci-dessous
    cartRows;

    // Tableaux et variables temporaires pour stocker les IDs du XML avant conversion
    rawAddressDeliveryId;
    rawAddressInvoiceId;
    rawCurrencyId;
    rawCustomerId;

    constructor(data = {}) {
        this.id = extractValue(data.id);

        // Stockage temporaire des identifiants bruts
        this.rawAddressDeliveryId = extractValue(data.id_address_delivery);
        this.rawAddressInvoiceId = extractValue(data.id_address_invoice);
        this.rawCurrencyId = extractValue(data.id_currency);
        this.rawCustomerId = extractValue(data.id_customer);

        // Initialisation par défaut
        this.addressDelivery = null;
        this.addressInvoice = null;
        this.currency = null;
        this.customer = null;

        this.idGuest = extractValue(data.id_guest);
        this.idLang = extractValue(data.id_lang);
        this.idShopGroup = extractValue(data.id_shop_group);
        this.idShop = extractValue(data.id_shop);
        this.idCarrier = extractValue(data.id_carrier);

        this.recyclable = extractValue(data.recyclable) === '1';
        this.gift = extractValue(data.gift) === '1';
        this.giftMessage = extractValue(data.gift_message);
        this.mobileTheme = extractValue(data.mobile_theme) === '1';
        this.deliveryOption = extractValue(data.delivery_option);
        this.secureKey = extractValue(data.secure_key);
        this.allowSeparatedPackage = extractValue(data.allow_seperated_package) === '1';
        this.dateAdd = extractValue(data.date_add);
        this.dateUpd = extractValue(data.date_upd);

        this.cartRows = [];
        this.parseAssociations(data.associations);
    }

    parseAssociations(associations) {
        if (!associations) return;
        if (associations.cart_rows?.cart_row) {
            const rows = Array.isArray(associations.cart_rows.cart_row)
                ? associations.cart_rows.cart_row
                : [associations.cart_rows.cart_row];

            // On mappe le XML vers notre structure d'objets temporaires
            this.cartRows = rows.map(r => new CartRow(r));
        }
    }

    // 🔄 TOUT EN OBJET : Convertit tous les IDs principaux et les lignes du panier en objets
    async chargerAssociations() {
        try {
            // 1. Chargement des entités globales du panier
            if (this.rawAddressDeliveryId && !this.addressDelivery) {
                if(String(this.rawAddressDeliveryId) !== '0') {
                    this.addressDelivery = await Address.getById(this.rawAddressDeliveryId);
                } else {
                    this.addressDelivery = null;
                }
            }
            if (this.rawAddressInvoiceId && !this.addressInvoice) {
                if(String(this.rawAddressInvoiceId) !== '0') {
                    this.addressInvoice = await Address.getById(this.rawAddressInvoiceId);
                } else {
                    this.addressInvoice = null;
                }
            }
            if (this.rawCurrencyId && !this.currency) {
                this.currency = await Currency.getById(this.rawCurrencyId);
            }
            if (this.rawCustomerId && !this.customer) {
                if (String(this.rawCustomerId) !== '0') {
                    this.customer = await Customer.getById(this.rawCustomerId);
                } else {
                    this.customer = null;
                }
            }

            // 2. Chargement en cascade pour chaque ligne (Product, Combination, etc.)
            for (let i = 0; i < this.cartRows.length; i++) {
                await this.cartRows[i].chargerAssociations();
            }
        } catch (err) {
            console.error(`Erreur chargement associations du panier ${this.id}:`, err);
        }
    }

    // GETTERS & SETTERS (Retournent directement les instances d'objets)
    getId() { return this.id; }
    setId(id) { this.id = id; }

    getAddressDelivery() { return this.addressDelivery; }
    setAddressDelivery(addr) { this.addressDelivery = addr; }

    getAddressInvoice() { return this.addressInvoice; }
    setAddressInvoice(addr) { this.addressInvoice = addr; }

    getCurrency() { return this.currency; }
    setCurrency(curr) { this.currency = curr; }

    getCustomer() { return this.customer; }
    setCustomer(cust) { this.customer = cust; }

    getIdGuest() { return this.idGuest; }
    setIdGuest(id) { this.idGuest = id; }
    getIdLang() { return this.idLang; }
    setIdLang(id) { this.idLang = id; }
    getIdShopGroup() { return this.idShopGroup; }
    setIdShopGroup(id) { this.idShopGroup = id; }
    getIdShop() { return this.idShop; }
    setIdShop(id) { this.idShop = id; }
    getIdCarrier() { return this.idCarrier; }
    setIdCarrier(id) { this.idCarrier = id; }
    getRecyclable() { return this.recyclable; }
    setRecyclable(val) { this.recyclable = !!val; }
    getGift() { return this.gift; }
    setGift(val) { this.gift = !!val; }
    getGiftMessage() { return this.giftMessage; }
    setGiftMessage(msg) { this.giftMessage = msg; }
    getMobileTheme() { return this.mobileTheme; }
    setMobileTheme(val) { this.mobileTheme = !!val; }
    getDeliveryOption() { return this.deliveryOption; }
    setDeliveryOption(opt) { this.deliveryOption = opt; }
    getSecureKey() { return this.secureKey; }
    setSecureKey(key) { this.secureKey = key; }
    getAllowSeparatedPackage() { return this.allowSeparatedPackage; }
    setAllowSeparatedPackage(val) { this.allowSeparatedPackage = !!val; }
    getDateAdd() { return this.dateAdd; }
    setDateAdd(date) { this.dateAdd = date; }
    getDateUpd() { return this.dateUpd; }
    setDateUpd(date) { this.dateUpd = date; }

    getCartRows() { return this.cartRows; }
    setCartRows(rows) { this.cartRows = rows; }

    toXml() {
        const idDelivery = typeof this.addressDelivery === 'object' ? this.addressDelivery?.getId() : this.rawAddressDeliveryId;
        const idInvoice = typeof this.addressInvoice === 'object' ? this.addressInvoice?.getId() : this.rawAddressInvoiceId;
        const idCurr = typeof this.currency === 'object' ? this.currency?.getId() : this.rawCurrencyId;
        const idCust = typeof this.customer === 'object' ? this.customer?.getId() : this.rawCustomerId;

        const xmlObj = {
            prestashop: {
                cart: {
                    id: this.id,
                    id_address_delivery: idDelivery,
                    id_address_invoice: idInvoice,
                    id_currency: idCurr,
                    id_customer: idCust,
                    id_guest: this.idGuest,
                    id_lang: this.idLang,
                    id_shop_group: this.idShopGroup,
                    id_shop: this.idShop,
                    id_carrier: this.idCarrier,
                    recyclable: this.recyclable ? 1 : 0,
                    gift: this.gift ? 1 : 0,
                    gift_message: this.giftMessage,
                    mobile_theme: this.mobileTheme ? 1 : 0,
                    delivery_option: this.deliveryOption,
                    secure_key: this.secureKey,
                    allow_seperated_package: this.allowSeparatedPackage ? 1 : 0,
                    associations: {
                        cart_rows: {
                            cart_row: this.cartRows.map(row => row.toXmlObject())
                        }
                    }
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/carts', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.carts?.cart || [];
            const list = Array.isArray(data) ? data : [data];

            const carts = list.map(item => new Cart(item));
            for (let i = 0; i < carts.length; i++) {
                await carts[i].chargerAssociations();
            }
            return carts;
        } catch (err) {
            console.error("Erreur Cart.getAll:", err);
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/carts/${id}`);
            const jsonObj = parser.parse(response.data);
            const cart = new Cart(jsonObj?.prestashop?.cart);

            await cart.chargerAssociations();
            return cart;
        } catch (err) {
            console.error(`Erreur Cart.getById(${id}):`, err);
            return null;
        }
    }

    static normalizeToArray(value) {
        if (!value) return [];
        return Array.isArray(value) ? value : [value];
    }

    static normalizeCartRows(cart) {
        const rows = Cart.normalizeToArray(cart?.associations?.cart_rows?.cart_row);
        return rows.map((row) => {
            return {
                idProduct: String(extractValue(row?.id_product) || '0'),
                idProductAttribute: String(extractValue(row?.id_product_attribute) || '0'),
                idAddressDelivery: String(extractValue(row?.id_address_delivery) || '0'),
                quantity: Number(extractValue(row?.quantity) || 0)
            };
        });
    }

    static mergeRow(rows, newRow) {
        const existing = rows.find((row) => {
            return (
                String(row.idProduct) === String(newRow.idProduct) &&
                String(row.idProductAttribute) === String(newRow.idProductAttribute) &&
                String(row.idAddressDelivery) === String(newRow.idAddressDelivery)
            );
        });

        if (existing) {
            existing.quantity += Number(newRow.quantity || 0);
        } else {
            rows.push(newRow);
        }
    }

    static buildCartXml({ idCart, context, rows }) {
        const cartRowsXml = rows
            .map((row) => {
                return `        <cart_row>
          <id_product>${row.idProduct}</id_product>
          <id_product_attribute>${row.idProductAttribute}</id_product_attribute>
          <id_address_delivery>${row.idAddressDelivery}</id_address_delivery>
          <quantity>${row.quantity}</quantity>
        </cart_row>`;
            })
            .join('\n');

        return `<?xml version="1.0" encoding="UTF-8"?>
<prestashop>
  <cart>
    ${idCart ? `<id>${idCart}</id>` : ''}
    <id_customer>${context.idCustomer}</id_customer>
    <id_address_delivery>${context.idAddressDelivery}</id_address_delivery>
    <id_address_invoice>${context.idAddressInvoice}</id_address_invoice>
    <id_currency>${context.idCurrency}</id_currency>
    <id_lang>${context.idLang}</id_lang>
    <id_shop_group>${context.idShopGroup}</id_shop_group>
    <id_shop>${context.idShop}</id_shop>
    <secure_key>${context.secureKey || ''}</secure_key>
    <associations>
      <cart_rows>
${cartRowsXml}
      </cart_rows>
    </associations>
  </cart>
</prestashop>`;
    }

    static async fetchCartById(idCart) {
        try {
            const response = await api.get('/carts/' + idCart, {
                params: { display: 'full' }
            });

            const jsonObj = parser.parse(response.data);
            return jsonObj?.prestashop?.cart || null;
        } catch (err) {
            console.error('Erreur lors du chargement du panier:', err);
            return null;
        }
    }

    static async fetchDeliveryAddressId(customerId) {
        if (!customerId || String(customerId) === '0') {
            return '0';
        }

        try {
            const response = await api.get('/addresses', {
                params: {
                    display: 'full',
                    'filter[id_customer]': customerId
                }
            });

            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.addresses?.address;
            if (!data) {
                return '0';
            }

            const list = Array.isArray(data) ? data : [data];
            const addressRaw = list[0];
            const addressId = extractValue(addressRaw?.id || addressRaw);
            return addressId ? String(addressId) : '0';
        } catch (err) {
            console.error('Erreur lors du chargement des adresses:', err);
            return '0';
        }
    }

    static async buildCartContext() {
        const session = getCustomerSession();
        const idCustomer = session?.id ? String(session.id) : '0';
        const idAddressDelivery = await Cart.fetchDeliveryAddressId(idCustomer);
        const secureKey = session?.secure_key ? String(session.secure_key) : '';

        return {
            idCustomer,
            idCurrency: '1',
            idLang: '1',
            idShop: '1',
            idShopGroup: '1',
            idAddressDelivery,
            idAddressInvoice: idAddressDelivery,
            secureKey
        };
    }

    static normalizeNewRow(cartRow, context) {
        if (cartRow instanceof CartRow) {
            return {
                idProduct: String(cartRow.rawProductId || cartRow.getProduct()?.getId() || '0'),
                idProductAttribute: String(cartRow.rawProductAttributeId || cartRow.getProductAttribute()?.getId() || '0'),
                idAddressDelivery: String(cartRow.rawAddressDeliveryId || cartRow.getAddressDelivery()?.getId() || context.idAddressDelivery || '0'),
                quantity: Number(cartRow.getQuantity() || 1)
            };
        }

        return {
            idProduct: String(cartRow?.idProduct || cartRow?.id_product || '0'),
            idProductAttribute: String(cartRow?.idProductAttribute || cartRow?.id_product_attribute || '0'),
            idAddressDelivery: String(cartRow?.idAddressDelivery || cartRow?.id_address_delivery || context.idAddressDelivery || '0'),
            quantity: Number(cartRow?.quantity || 1)
        };
    }

    static saveStoredCartCount(activeCartId, context, rows) {
        if (!activeCartId) return;
        const itemsCount = rows.reduce((sum, row) => sum + Number(row.quantity || 0), 0);

        saveStoredCart({
            idCart: activeCartId,
            idCustomer: context.idCustomer,
            idAddressDelivery: context.idAddressDelivery,
            idAddressInvoice: context.idAddressInvoice,
            itemsCount
        }, context.idCustomer);
    }

    static async createCart(cartRow, context = null) {
        const resolvedContext = context || await Cart.buildCartContext();
        const row = Cart.normalizeNewRow(cartRow, resolvedContext);
        const rows = [row];
        const xml = Cart.buildCartXml({
            idCart: null,
            context: resolvedContext,
            rows
        });

        try {
            const response = await api.post('/carts', xml, {
                headers: { 'Content-Type': 'application/xml' }
            });

            const jsonObj = parser.parse(response.data);
            const createdCart = jsonObj?.prestashop?.cart;
            const createdId = extractValue(createdCart?.id || createdCart);
            if (createdId) {
                Cart.saveStoredCartCount(String(createdId), resolvedContext, rows);
                return String(createdId);
            }
            return null;
        } catch (err) {
            console.error('Erreur lors de la creation du panier:', err);
            return null;
        }
    }

    static async addToCart(cartRow, context = null) {
        const resolvedContext = context || await Cart.buildCartContext();
        const newRow = Cart.normalizeNewRow(cartRow, resolvedContext);

        const storedCart = getStoredCart(resolvedContext.idCustomer);
        const storedCartId = storedCart?.idCart ? String(storedCart.idCart) : null;

        if (storedCartId) {
            const remoteCart = await Cart.fetchCartById(storedCartId);
            if (!remoteCart) {
                removeStoredCart(resolvedContext.idCustomer);
            }
        }

        const activeStoredCart = getStoredCart(resolvedContext.idCustomer);
        const activeCartId = activeStoredCart?.idCart ? String(activeStoredCart.idCart) : null;

        if (activeCartId) {
            const remoteCart = await Cart.fetchCartById(activeCartId);
            if (!remoteCart) {
                removeStoredCart(resolvedContext.idCustomer);
                return await Cart.createCart(newRow, resolvedContext);
            }

            const rows = Cart.normalizeCartRows(remoteCart);
            Cart.mergeRow(rows, newRow);

            const xml = Cart.buildCartXml({
                idCart: activeCartId,
                context: resolvedContext,
                rows
            });

            await api.put('/carts/' + activeCartId, xml, {
                headers: { 'Content-Type': 'application/xml' }
            });

            Cart.saveStoredCartCount(activeCartId, resolvedContext, rows);
            return activeCartId;
        }

        return await Cart.createCart(newRow, resolvedContext);
    }

    static async deleteToCart(cartRow, context = null) {
        const resolvedContext = context || await Cart.buildCartContext();
        const storedCart = getStoredCart(resolvedContext.idCustomer);
        const activeCartId = storedCart?.idCart ? String(storedCart.idCart) : null;
        if (!activeCartId) return null;

        const remoteCart = await Cart.fetchCartById(activeCartId);
        if (!remoteCart) {
            removeStoredCart(resolvedContext.idCustomer);
            return null;
        }

        const target = Cart.normalizeNewRow(cartRow, resolvedContext);
        const rows = Cart.normalizeCartRows(remoteCart).filter((row) => {
            return !(
                String(row.idProduct) === String(target.idProduct) &&
                String(row.idProductAttribute) === String(target.idProductAttribute) &&
                String(row.idAddressDelivery) === String(target.idAddressDelivery)
            );
        });

        const xml = Cart.buildCartXml({
            idCart: activeCartId,
            context: resolvedContext,
            rows
        });

        await api.put('/carts/' + activeCartId, xml, {
            headers: { 'Content-Type': 'application/xml' }
        });

        Cart.saveStoredCartCount(activeCartId, resolvedContext, rows);
        return activeCartId;
    }

    static async updateRowQuantity(cartRow, quantity, context = null) {
        const resolvedContext = context || await Cart.buildCartContext();
        const storedCart = getStoredCart(resolvedContext.idCustomer);
        const activeCartId = storedCart?.idCart ? String(storedCart.idCart) : null;
        if (!activeCartId) return null;

        const remoteCart = await Cart.fetchCartById(activeCartId);
        if (!remoteCart) {
            removeStoredCart(resolvedContext.idCustomer);
            return null;
        }

        const target = Cart.normalizeNewRow(cartRow, resolvedContext);
        const newQuantity = Math.max(1, parseInt(quantity, 10) || 1);
        const rows = Cart.normalizeCartRows(remoteCart);
        const existing = rows.find((row) => {
            return (
                String(row.idProduct) === String(target.idProduct) &&
                String(row.idProductAttribute) === String(target.idProductAttribute) &&
                String(row.idAddressDelivery) === String(target.idAddressDelivery)
            );
        });

        if (existing) {
            existing.quantity = newQuantity;
        } else {
            target.quantity = newQuantity;
            rows.push(target);
        }

        const xml = Cart.buildCartXml({
            idCart: activeCartId,
            context: resolvedContext,
            rows
        });

        await api.put('/carts/' + activeCartId, xml, {
            headers: { 'Content-Type': 'application/xml' }
        });

        Cart.saveStoredCartCount(activeCartId, resolvedContext, rows);
        return activeCartId;
    }

    static async deleteCart(context = null) {
        const resolvedContext = context || await Cart.buildCartContext();
        const storedCart = getStoredCart(resolvedContext.idCustomer);
        const activeCartId = storedCart?.idCart ? String(storedCart.idCart) : null;
        if (!activeCartId) return null;

        try {
            await api.delete('/carts/' + activeCartId);
        } catch (err) {
            console.error('Erreur lors de la suppression du panier:', err);
            return null;
        }

        removeStoredCart(resolvedContext.idCustomer);
        return activeCartId;
    }

    static async emptyCart(context = null) {
        const resolvedContext = context || await Cart.buildCartContext();
        const storedCart = getStoredCart(resolvedContext.idCustomer);
        const activeCartId = storedCart?.idCart ? String(storedCart.idCart) : null;
        if (!activeCartId) return null;

        const remoteCart = await Cart.fetchCartById(activeCartId);
        if (!remoteCart) {
            removeStoredCart(resolvedContext.idCustomer);
            return null;
        }

        const rows = [];
        const xml = Cart.buildCartXml({
            idCart: activeCartId,
            context: resolvedContext,
            rows
        });

        await api.put('/carts/' + activeCartId, xml, {
            headers: { 'Content-Type': 'application/xml' }
        });

        Cart.saveStoredCartCount(activeCartId, resolvedContext, rows);
        return activeCartId;
    }
}
