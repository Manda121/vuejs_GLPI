// src/models/StockAvailable.js
import { api, parser, builder, extractValue } from '../api.js';

export class StockAvailable {
    id;
    idProduct;
    idProductAttribute;
    idShop;
    idShopGroup;
    quantity;
    dependsOnStock;
    outOfStock;
    location;

    constructor(data = {}) {
        this.id = extractValue(data.id);
        this.idProduct = extractValue(data.id_product);
        this.idProductAttribute = extractValue(data.id_product_attribute);
        this.idShop = extractValue(data.id_shop);
        this.idShopGroup = extractValue(data.id_shop_group);
        this.quantity = parseInt(extractValue(data.quantity)) || 0;
        this.dependsOnStock = extractValue(data.depends_on_stock) === '1';
        this.outOfStock = parseInt(extractValue(data.out_of_stock)) || 0;
        this.location = extractValue(data.location);
    }

    // Getters & Setters
    getId() { return this.id; }
    getIdProduct() { return this.idProduct; }
    getIdProductAttribute() { return this.idProductAttribute; }
    getQuantity() { return this.quantity; }
    setQuantity(qty) { this.quantity = parseInt(qty) || 0; }
    getLocation() { return this.location; }
    setLocation(loc) { this.location = loc; }

    // Fonction métier utile : le produit est-il disponible à la vente ?
    isInStock() {
        return this.quantity > 0 || this.outOfStock === 1; // 1 = permet la commande hors stock
    }

    toXml() {
        const xmlObj = {
            prestashop: {
                stock_available: {
                    id: this.id,
                    id_product: this.idProduct,
                    id_product_attribute: this.idProductAttribute,
                    quantity: this.quantity,
                    location: this.location
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/stock_availables', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.stock_availables?.stock_available || [];
            const list = Array.isArray(data) ? data : [data];
            return list.map(item => new StockAvailable(item));
        } catch (err) {
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/stock_availables/${id}`);
            const jsonObj = parser.parse(response.data);
            return new StockAvailable(jsonObj?.prestashop?.stock_available);
        } catch (err) {
            return null;
        }
    }
}