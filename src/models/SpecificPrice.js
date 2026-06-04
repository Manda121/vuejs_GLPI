// src/models/SpecificPrice.js
import { api, parser, builder, extractValue } from '../api.js';

export class SpecificPrice {
    id;
    idShopGroup;
    idShop;
    idCart;
    idProduct;
    idProductAttribute;
    idCurrency;
    idCountry;
    idGroup;
    idCustomer;
    idSpecificPriceRule;
    price;
    fromQuantity;
    reduction;
    reductionTax;
    reductionType;
    from;
    to;

    constructor(data = {}) {
        this.id = extractValue(data.id);
        this.idShopGroup = extractValue(data.id_shop_group);
        this.idShop = extractValue(data.id_shop);
        this.idCart = extractValue(data.id_cart);
        this.idProduct = extractValue(data.id_product);
        this.idProductAttribute = extractValue(data.id_product_attribute);
        this.idCurrency = extractValue(data.id_currency);
        this.idCountry = extractValue(data.id_country);
        this.idGroup = extractValue(data.id_group);
        this.idCustomer = extractValue(data.id_customer);
        this.idSpecificPriceRule = extractValue(data.id_specific_price_rule);
        this.price = parseFloat(extractValue(data.price)) || 0;
        this.fromQuantity = parseInt(extractValue(data.from_quantity)) || 1;
        this.reduction = parseFloat(extractValue(data.reduction)) || 0;
        this.reductionTax = extractValue(data.reduction_tax) === '1';
        this.reductionType = extractValue(data.reduction_type); // "percentage" ou "amount"
        this.from = extractValue(data.from);
        this.to = extractValue(data.to);
    }

    // Getters & Setters
    getId() { return this.id; }
    getIdProduct() { return this.idProduct; }
    setIdProduct(id) { this.idProduct = id; }
    getPrice() { return this.price; }
    setPrice(price) { this.price = price; }
    getReduction() { return this.reduction; }
    setReduction(red) { this.reduction = red; }
    getReductionType() { return this.reductionType; }
    setReductionType(type) { this.reductionType = type; }

    // Fonction métier utile : savoir si la promo est actuellement valide
    isCurrentlyActive() {
        const now = new Date();
        const dateFrom = this.from && this.from !== '0000-00-00 00:00:00' ? new Date(this.from) : null;
        const dateTo = this.to && this.to !== '0000-00-00 00:00:00' ? new Date(this.to) : null;
        
        if (dateFrom && now < dateFrom) return false;
        if (dateTo && now > dateTo) return false;
        return true;
    }

    toXml() {
        const xmlObj = {
            prestashop: {
                specific_price: {
                    id: this.id,
                    id_product: this.idProduct,
                    price: this.price,
                    reduction: this.reduction,
                    reduction_type: this.reductionType,
                    from: this.from,
                    to: this.to
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/specific_prices', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.specific_prices?.specific_price || [];
            const list = Array.isArray(data) ? data : [data];
            return list.map(item => new SpecificPrice(item));
        } catch (err) {
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/specific_prices/${id}`);
            const jsonObj = parser.parse(response.data);
            return new SpecificPrice(jsonObj?.prestashop?.specific_price);
        } catch (err) {
            return null;
        }
    }
}