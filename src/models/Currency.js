// src/models/Currency.js
import { api, parser, builder, extractValue } from '../api.js';

export class Currency {
    id;
    names;
    name;
    symbol;
    isoCode;
    numericIsoCode;
    precision;
    conversionRate;
    deleted;
    active;
    unofficial;
    modified;
    pattern;

    constructor(data = {}) {
        this.id = extractValue(data.id);
        this.names = extractValue(data.names);
        this.name = extractValue(data.name);
        this.symbol = extractValue(data.symbol);
        this.isoCode = extractValue(data.iso_code);
        this.numericIsoCode = extractValue(data.numeric_iso_code);
        this.precision = parseInt(extractValue(data.precision), 10) || 0;
        this.conversionRate = parseFloat(extractValue(data.conversion_rate)) || 0.0;
        this.deleted = extractValue(data.deleted) === '1';
        this.active = extractValue(data.active) === '1';
        this.unofficial = extractValue(data.unofficial) === '1';
        this.modified = extractValue(data.modified) === '1';
        this.pattern = extractValue(data.pattern);
    }

    getId() { return this.id; }
    setId(id) { this.id = id; }

    getName() { return this.name; }
    setName(name) { this.name = name; }

    getSymbol() { return this.symbol; }
    setSymbol(symbol) { this.symbol = symbol; }

    getIsoCode() { return this.isoCode; }
    setIsoCode(code) { this.isoCode = code; }

    getConversionRate() { return this.conversionRate; }
    setConversionRate(rate) { this.conversionRate = parseFloat(rate) || 0.0; }

    getActive() { return this.active; }
    setActive(active) { this.active = !!active; }

    toXml() {
        const xmlObj = {
            prestashop: {
                currency: {
                    id: this.id,
                    name: this.name,
                    symbol: { language: { '@_id': '1', '#text': this.symbol } },
                    iso_code: this.isoCode,
                    numeric_iso_code: this.numericIsoCode,
                    precision: this.precision,
                    conversion_rate: this.conversionRate,
                    active: this.active ? 1 : 0
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/currencies', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.currencies?.currency || [];
            const list = Array.isArray(data) ? data : [data];
            return list.map(item => new Currency(item));
        } catch (err) {
            console.error('Erreur Currency.getAll:', err);
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/currencies/${id}`);
            const jsonObj = parser.parse(response.data);
            return new Currency(jsonObj?.prestashop?.currency);
        } catch (err) {
            console.error(`Erreur Currency.getById(${id}):`, err);
            return null;
        }
    }
}
