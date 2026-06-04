// src/models/TaxRule.js
import { api, parser, builder, extractValue } from '../api.js';
import { TaxRuleGroup } from './TaxRuleGroup.js';
import { Tax } from './Tax.js';

export class TaxRule {
    id;
    
    // 🎯 Référencements sous forme de vrais objets et non d'identifiants textuels
    taxRuleGroup;
    tax;
    
    idState;
    idCountry;
    zipcodeFrom;
    zipcodeTo;
    behavior;
    description;

    constructor(data = {}) {
        this.id = extractValue(data.id);
        
        // Stockage temporaire des identifiants reçus du flux XML
        this.taxRuleGroup = extractValue(data.id_tax_rules_group);
        this.tax = extractValue(data.id_tax);
        
        this.idState = extractValue(data.id_state);
        this.idCountry = extractValue(data.id_country);
        this.zipcodeFrom = extractValue(data.zipcode_from);
        this.zipcodeTo = extractValue(data.zipcode_to);
        this.behavior = parseInt(extractValue(data.behavior)) || 0;
        this.description = extractValue(data.description);
    }

    // 🔄 Transformation des IDs bruts en instances de classes réelles
    async chargerAssociations() {
        try {
            if (this.taxRuleGroup && typeof this.taxRuleGroup !== 'object') {
                const res = await TaxRuleGroup.getById(this.taxRuleGroup);
                if (res) this.taxRuleGroup = res;
            }
            if (this.tax && typeof this.tax !== 'object') {
                const res = await Tax.getById(this.tax);
                if (res) this.tax = res;
            }
        } catch (err) {
            console.error(`Erreur chargement associations TaxRule ${this.id}:`, err);
        }
    }

    // Getters & Setters
    getId() { return this.id; }
    setId(id) { this.id = id; }

    getTaxRuleGroup() { return this.taxRuleGroup; }
    setTaxRuleGroup(group) { this.taxRuleGroup = group; }

    getTax() { return this.tax; }
    setTax(tax) { this.tax = tax; }

    getIdState() { return this.idState; }
    setIdState(state) { this.idState = state; }

    getIdCountry() { return this.idCountry; }
    setIdCountry(country) { this.idCountry = country; }

    getZipcodeFrom() { return this.zipcodeFrom; }
    setZipcodeFrom(zip) { this.zipcodeFrom = zip; }

    getZipcodeTo() { return this.zipcodeTo; }
    setZipcodeTo(zip) { this.zipcodeTo = zip; }

    getBehavior() { return this.behavior; }
    setBehavior(behavior) { this.behavior = parseInt(behavior) || 0; }

    getDescription() { return this.description; }
    setDescription(desc) { this.description = desc; }

    toXml() {
        // Extraction sécurisée des identifiants numériques pour générer le XML
        const idGroup = typeof this.taxRuleGroup === 'object' ? this.taxRuleGroup.getId() : this.taxRuleGroup;
        const idTaxObj = typeof this.tax === 'object' ? this.tax.getId() : this.tax;

        const xmlObj = {
            prestashop: {
                tax_rule: {
                    id: this.id,
                    id_tax_rules_group: idGroup,
                    id_tax: idTaxObj,
                    id_state: this.idState,
                    id_country: this.idCountry,
                    zipcode_from: this.zipcodeFrom,
                    zipcode_to: this.zipcodeTo,
                    behavior: this.behavior,
                    description: this.description
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/tax_rules', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.tax_rules?.tax_rule || [];
            const list = Array.isArray(data) ? data : [data];
            
            const rules = list.map(item => new TaxRule(item));
            for (let i = 0; i < rules.length; i++) {
                await rules[i].chargerAssociations();
            }
            return rules;
        } catch (err) {
            console.error("Erreur TaxRule.getAll:", err);
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/tax_rules/${id}`);
            const jsonObj = parser.parse(response.data);
            const taxRule = new TaxRule(jsonObj?.prestashop?.tax_rule);
            
            await taxRule.chargerAssociations();
            return taxRule;
        } catch (err) {
            console.error(`Erreur TaxRule.getById(${id}):`, err);
            return null;
        }
    }

    static async getByGroup(idTaxRuleGroup) {
        try {
            // On utilise le filtre PrestaShop ?filter[id_tax_rules_group]=ID
            const response = await api.get('/tax_rules', { 
                params: { 
                    display: 'full',
                    'filter[id_tax_rules_group]': idTaxRuleGroup
                } 
            });
            
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.tax_rules?.tax_rule || [];
            
            // Sécurité si PrestaShop renvoie un objet unique au lieu d'un tableau
            const list = Array.isArray(data) ? data : [data];
            
            // On transforme les résultats en objets TaxRule
            const rules = list.map(item => new TaxRule(item));
            
            // On charge les objets enfants (Tax et TaxRuleGroup) pour chaque règle trouvée
            for (let i = 0; i < rules.length; i++) {
                await rules[i].chargerAssociations();
            }
            
            return rules;
        } catch (err) {
            console.error(`Erreur TaxRule.getByGroup(${idTaxRuleGroup}):`, err);
            return [];
        }
    }
}