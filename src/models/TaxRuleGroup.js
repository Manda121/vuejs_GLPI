// src/models/TaxRuleGroup.js
import { api, parser, builder, extractValue } from '../api.js';

export class TaxRuleGroup {
    id;
    name;
    active;
    deleted;
    dateAdd;
    dateUpd;

    constructor(data = {}) {
        this.id = extractValue(data.id);
        this.name = extractValue(data.name);
        this.active = extractValue(data.active) === '1';
        this.deleted = extractValue(data.deleted) === '1';
        this.dateAdd = extractValue(data.date_add);
        this.dateUpd = extractValue(data.date_upd);
    }

    // Getters & Setters
    getId() { return this.id; }
    setId(id) { this.id = id; }

    getName() { return this.name; }
    setName(name) { this.name = name; }

    getActive() { return this.active; }
    setActive(active) { this.active = !!active; }

    getDeleted() { return this.deleted; }
    setDeleted(deleted) { this.deleted = !!deleted; }

    getDateAdd() { return this.dateAdd; }
    setDateAdd(date) { this.dateAdd = date; }

    getDateUpd() { return this.dateUpd; }
    setDateUpd(date) { this.dateUpd = date; }

    toXml() {
        const xmlObj = {
            prestashop: {
                tax_rule_group: {
                    id: this.id,
                    name: this.name,
                    active: this.active ? 1 : 0,
                    deleted: this.deleted ? 1 : 0
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/tax_rule_groups', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.tax_rule_groups?.tax_rule_group || [];
            const list = Array.isArray(data) ? data : [data];
            return list.map(item => new TaxRuleGroup(item));
        } catch (err) {
            console.error("Erreur TaxRuleGroup.getAll:", err);
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/tax_rule_groups/${id}`);
            const jsonObj = parser.parse(response.data);
            return new TaxRuleGroup(jsonObj?.prestashop?.tax_rule_group);
        } catch (err) {
            console.error(`Erreur TaxRuleGroup.getById(${id}):`, err);
            return null;
        }
    }
}