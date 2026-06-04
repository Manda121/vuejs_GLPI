import { extractValue } from '../api.js';
import { Product } from './Product.js';
import { Combination } from './Combination.js';
import { Address } from './Address.js';

/**
 * 🛒 Ligne du panier (cart_row)
 */
export class CartRow {
    // Les propriétés de liaisons deviennent directement des Objets réels
    product;
    productAttribute; // Représente la déclinaison (Combination)
    addressDelivery;
    
    idCustomization;
    quantity;

    // Variables de stockage temporaire des IDs
    rawProductId;
    rawProductAttributeId;
    rawAddressDeliveryId;

    constructor(row = {}) {
        this.rawProductId = extractValue(row.id_product);
        this.rawProductAttributeId = extractValue(row.id_product_attribute);
        this.rawAddressDeliveryId = extractValue(row.id_address_delivery);
        
        this.product = null;
        this.productAttribute = null;
        this.addressDelivery = null;

        this.idCustomization = extractValue(row.id_customization);
        this.quantity = parseInt(extractValue(row.quantity)) || 1;
    }

    async chargerAssociations() {
        if (this.rawProductId && !this.product) {
            this.product = await Product.getById(this.rawProductId);
        }
        if (this.rawProductAttributeId && !this.productAttribute) {
            // Dans PrestaShop, id_product_attribute référence l'API /combinations
            this.productAttribute = await Combination.getById(this.rawProductAttributeId);
        }
        if (this.rawAddressDeliveryId && !this.addressDelivery) {
            this.addressDelivery = await Address.getById(this.rawAddressDeliveryId);
        }
    }

    getProduct() { return this.product; }
    setProduct(prod) { this.product = prod; }

    getProductAttribute() { return this.productAttribute; }
    setProductAttribute(comb) { this.productAttribute = comb; }

    getAddressDelivery() { return this.addressDelivery; }
    setAddressDelivery(addr) { this.addressDelivery = addr; }

    getIdCustomization() { return this.idCustomization; }
    setIdCustomization(id) { this.idCustomization = id; }

    getQuantity() { return this.quantity; }
    setQuantity(qty) { this.quantity = parseInt(qty) || 1; }

    // Convertit la ligne en structure JSON simplifiée propre pour le builder XML global
    toXmlObject() {
        const idProd = typeof this.product === 'object' ? this.product?.getId() : this.rawProductId;
        const idAttr = typeof this.productAttribute === 'object' ? this.productAttribute?.getId() : this.rawProductAttributeId;
        const idAddr = typeof this.addressDelivery === 'object' ? this.addressDelivery?.getId() : this.rawAddressDeliveryId;

        return {
            id_product: idProd,
            id_product_attribute: idAttr,
            id_address_delivery: idAddr,
            id_customization: this.idCustomization,
            quantity: this.quantity
        };
    }
}
