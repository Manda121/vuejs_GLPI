// src/models/Combination.js
import { api, parser, builder, extractValue } from '../api.js';
// Importation du modèle pour transformer les IDs en vrais objets
import { ProductOptionValue } from './ProductOptionValue.js';

export class Combination {
    id;
    idProduct;
    ean13;
    isbn;
    upc;
    mpn;
    reference;
    supplierReference;
    wholesalePrice;
    price;
    ecotax;
    weight;
    unitPriceImpact;
    minimalQuantity;
    lowStockThreshold;
    lowStockAlert;
    defaultOn;
    availableDate;
    
    // Contienra de vraies instances de ProductOptionValue[] après chargement
    associatedProductOptionValues;
    associatedImages;

    // Tableau temporaire pour stocker les IDs reçus du XML avant la conversion
    rawProductOptionValuesIds;

    constructor(data = {}) {
        this.id = extractValue(data.id);
        this.idProduct = extractValue(data.id_product);
        this.ean13 = extractValue(data.ean13);
        this.isbn = extractValue(data.isbn);
        this.upc = extractValue(data.upc);
        this.mpn = extractValue(data.mpn);
        this.reference = extractValue(data.reference);
        this.supplierReference = extractValue(data.supplier_reference);
        this.wholesalePrice = parseFloat(extractValue(data.wholesale_price)) || 0;
        this.price = parseFloat(extractValue(data.price)) || 0;
        this.ecotax = parseFloat(extractValue(data.ecotax)) || 0;
        this.weight = parseFloat(extractValue(data.weight)) || 0;
        this.unitPriceImpact = parseFloat(extractValue(data.unit_price_impact)) || 0;
        this.minimalQuantity = parseInt(extractValue(data.minimal_quantity)) || 1;
        this.lowStockThreshold = extractValue(data.low_stock_threshold);
        this.lowStockAlert = extractValue(data.low_stock_alert) === '1';
        this.defaultOn = extractValue(data.default_on) === '1';
        this.availableDate = extractValue(data.available_date);

        this.rawProductOptionValuesIds = [];
        this.associatedProductOptionValues = [];
        this.associatedImages = [];
        this.parseAssociations(data.associations);
    }

    parseAssociations(associations) {
        if (!associations) return;
        if (associations.product_option_values?.product_option_value) {
            const opts = Array.isArray(associations.product_option_values.product_option_value) 
                ? associations.product_option_values.product_option_value 
                : [associations.product_option_values.product_option_value];
            // On stocke d'abord les identifiants bruts
            this.rawProductOptionValuesIds = opts.map(o => extractValue(o.id));
        }
        if (associations.images?.image) {
            const imgs = Array.isArray(associations.images.image) ? associations.images.image : [associations.images.image];
            this.associatedImages = imgs.map(i => extractValue(i.id));
        }
    }

    // 🔄 TOUT EN OBJET : Cette méthode va remplacer les IDs bruts par de vrais objets ProductOptionValue
    async chargerAssociations() {
        try {
            if (this.rawProductOptionValuesIds.length > 0 && this.associatedProductOptionValues.length === 0) {
                for (const id of this.rawProductOptionValuesIds) {
                    const obj = await ProductOptionValue.getById(id);
                    if (obj) {
                        this.associatedProductOptionValues.push(obj);
                    }
                }
            }
        } catch (err) {
            console.error(`Erreur lors de la transformation en objets des options de la combinaison ${this.id}:`, err);
        }
    }

    // Getters & Setters
    getId() { return this.id; }
    setId(id) { this.id = id; }
    getIdProduct() { return this.idProduct; }
    setIdProduct(id) { this.idProduct = id; }
    getEan13() { return this.ean13; }
    setEan13(ean) { this.ean13 = ean; }
    getReference() { return this.reference; }
    setReference(ref) { this.reference = ref; }
    getPrice() { return this.price; }
    setPrice(price) { this.price = price; }
    getMinimalQuantity() { return this.minimalQuantity; }
    setMinimalQuantity(qty) { this.minimalQuantity = qty; }
    getDefaultOn() { return this.defaultOn; }
    setDefaultOn(def) { this.defaultOn = def; }
    getPriceImpact() { return this.unitPriceImpact; }
    
    // Retourne désormais le tableau de vrais objets ProductOptionValue[]
    getAssociatedProductOptionValues() { return this.associatedProductOptionValues; }
    getAssociatedImages() { return this.associatedImages; }

    toXml() {
        const xmlObj = {
            prestashop: {
                combination: {
                    id: this.id,
                    id_product: this.idProduct,
                    reference: this.reference,
                    price: this.price,
                    minimal_quantity: this.minimalQuantity,
                    default_on: this.defaultOn ? 1 : 0
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/combinations', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.combinations?.combination || [];
            const list = Array.isArray(data) ? data : [data];
            
            const listeCombinations = list.map(item => new Combination(item));

            // On convertit les associations en objets pour toute la liste
            for(let i = 0; i < listeCombinations.length; i++) {
                await listeCombinations[i].chargerAssociations();
            }

            return listeCombinations;
        } catch (err) {
            console.error("Erreur Combination.getAll:", err);
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/combinations/${id}`);
            const jsonObj = parser.parse(response.data);
            const combination = new Combination(jsonObj?.prestashop?.combination);
            
            // On convertit les associations en objets avant de retourner l'élément
            await combination.chargerAssociations();
            return combination;
        } catch (err) {
            console.error(`Erreur Combination.getById(${id}):`, err);
            return null;
        }
    }
}