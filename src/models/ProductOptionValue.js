// src/models/ProductOptionValue.js
import { api, parser, builder, extractValue } from '../api.js';
// Importation du modèle sans le modifier
import { ProductOption } from './ProductOption.js';

export class ProductOptionValue {
    id;
    
    // 🎯 Changement de nom : Ce n'est plus un ID, c'est le véritable objet ProductOption
    productOption;
    
    color;
    position;
    name;

    constructor(data = {}) {
        this.id = extractValue(data.id);
        
        // Au tout début, on stocke temporairement l'identifiant brut reçu du XML
        this.productOption = extractValue(data.id_attribute_group);
        
        this.color = extractValue(data.color);
        this.position = parseInt(extractValue(data.position)) || 0;
        this.name = extractValue(data.name);
    }

    // 🔄 Méthode pour remplacer l'ID brut par la vraie instance de l'objet
    async chargerAssociations() {
        try {
            // Si c'est encore un identifiant brute (une chaîne ou un nombre), on récupère l'objet
            if (this.productOption && typeof this.productOption !== 'object') {
                const res = await ProductOption.getById(this.productOption);
                if (res) {
                    this.productOption = res; // On remplace l'ID par le VRAI OBJET
                }
            }
        } catch (err) {
            console.error(`Erreur lors du chargement de l'attribut pour la valeur ${this.id}:`, err);
        }
    }

    // GETTERS & SETTERS (Mis à jour avec le nouveau nom)
    getId() { return this.id; }
    setId(id) { this.id = id; }
    
    // Getter propre qui retourne l'objet complet
    getProductOption() { return this.productOption; }
    setProductOption(obj) { this.productOption = obj; }
    
    getColor() { return this.color; }
    setColor(color) { this.color = color; }
    
    getPosition() { return this.position; }
    setPosition(pos) { this.position = parseInt(pos) || 0; }
    
    getName() { return this.name; }
    setName(name) { this.name = name; }

    toXml() {
        // Sécurité pour le XML : si c'est un objet, on extrait uniquement son ID numérique pour l'API
        const idGroup = typeof this.productOption === 'object' 
            ? this.productOption.getId() 
            : this.productOption;

        const xmlObj = {
            prestashop: {
                product_option_value: {
                    id: this.id,
                    id_attribute_group: idGroup, // L'API PrestaShop attend toujours ce nom de balise
                    color: this.color,
                    position: this.position,
                    name: { language: { '@_id': '1', '#text': this.name } }
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/product_option_values', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.product_option_values?.product_option_value || [];
            const list = Array.isArray(data) ? data : [data];
            
            const valeurs = list.map(item => new ProductOptionValue(item));
            
            // On charge automatiquement l'objet complet pour chaque élément de la liste
            for (let i = 0; i < valeurs.length; i++) {
                await valeurs[i].chargerAssociations();
            }
            
            return valeurs;
        } catch (err) {
            console.error("Erreur ProductOptionValue.getAll:", err);
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/product_option_values/${id}`);
            const jsonObj = parser.parse(response.data);
            const optionValue = new ProductOptionValue(jsonObj?.prestashop?.product_option_value);
            
            // On charge l'objet associé avant de renvoyer le résultat
            await optionValue.chargerAssociations();
            
            return optionValue;
        } catch (err) {
            console.error(`Erreur ProductOptionValue.getById(${id}):`, err);
            return null;
        }
    }
}