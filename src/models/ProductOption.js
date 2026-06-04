// src/models/ProductOption.js
import { api, parser, builder, extractValue } from '../api.js';

export class ProductOption {
    id;
    isColorGroup;
    groupType;
    position;
    name;
    publicName;
    rawProductOptionValuesIds;

    constructor(data = {}) {
        this.id = extractValue(data.id);
        this.isColorGroup = extractValue(data.is_color_group) === '1';
        this.groupType = extractValue(data.group_type);
        this.position = parseInt(extractValue(data.position)) || 0;
        this.name = extractValue(data.name);
        this.publicName = extractValue(data.public_name);
        
        this.rawProductOptionValuesIds = [];
        this.parseAssociations(data.associations);
    }

    parseAssociations(associations) {
        if (!associations) return;
        if (associations.product_option_values?.product_option_value) {
            const list = Array.isArray(associations.product_option_values.product_option_value) 
                ? associations.product_option_values.product_option_value 
                : [associations.product_option_values.product_option_value];
            this.rawProductOptionValuesIds = list.map(v => extractValue(v.id));
        }
    }

    // Getters & Setters
    getId() { return this.id; }
    setId(id) { this.id = id; }
    
    getIsColorGroup() { return this.isColorGroup; }
    setIsColorGroup(val) { this.isColorGroup = !!val; }

    getGroupType() { return this.groupType; }
    setGroupType(type) { this.groupType = type; }

    getPosition() { return this.position; }
    setPosition(pos) { this.position = parseInt(pos) || 0; }

    getName() { return this.name; }
    setName(name) { this.name = name; }

    getPublicName() { return this.publicName; }
    setPublicName(pName) { this.publicName = pName; }

    toXml() {
        const xmlObj = {
            prestashop: {
                product_option: {
                    id: this.id,
                    is_color_group: this.isColorGroup ? 1 : 0,
                    group_type: this.groupType,
                    name: { language: { '@_id': '1', '#text': this.name } },
                    public_name: { language: { '@_id': '1', '#text': this.publicName } }
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/product_options', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.product_options?.product_option || [];
            const list = Array.isArray(data) ? data : [data];
            return list.map(item => new ProductOption(item));
        } catch (err) {
            console.error("Erreur ProductOption.getAll:", err);
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/product_options/${id}`);
            const jsonObj = parser.parse(response.data);
            return new ProductOption(jsonObj?.prestashop?.product_option);
        } catch (err) {
            console.error(`Erreur ProductOption.getById(${id}):`, err);
            return null;
        }
    }
}