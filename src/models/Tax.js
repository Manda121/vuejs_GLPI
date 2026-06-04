// src/models/Tax.js
import { api, parser, builder, extractValue } from '../api.js';

export class Tax {
    id;
    rate;
    active;
    deleted;
    name;

    constructor(data = {}) {
        this.id = extractValue(data.id);
        this.rate = parseFloat(extractValue(data.rate)) || 0.0;
        this.active = extractValue(data.active) === '1';
        this.deleted = extractValue(data.deleted) === '1';
        this.name = extractValue(data.name);
    }

    // Getters & Setters
    getId() { return this.id; }
    setId(id) { this.id = id; }

    getRate() { return this.rate; }
    setRate(rate) { this.rate = parseFloat(rate) || 0.0; }

    getActive() { return this.active; }
    setActive(active) { this.active = !!active; }

    getDeleted() { return this.deleted; }
    setDeleted(deleted) { this.deleted = !!deleted; }

    getName() { return this.name; }
    setName(name) { this.name = name; }

    toXml() {
        const xmlObj = {
            prestashop: {
                tax: {
                    id: this.id,
                    rate: this.rate,
                    active: this.active ? 1 : 0,
                    deleted: this.deleted ? 1 : 0,
                    name: { language: { '@_id': '1', '#text': this.name } }
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/taxes', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.taxes?.tax || [];
            const list = Array.isArray(data) ? data : [data];
            return list.map(item => new Tax(item));
        } catch (err) {
            console.error("Erreur Tax.getAll:", err);
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/taxes/${id}`);
            const jsonObj = parser.parse(response.data);
            return new Tax(jsonObj?.prestashop?.tax);
        } catch (err) {
            console.error(`Erreur Tax.getById(${id}):`, err);
            return null;
        }
    }
}