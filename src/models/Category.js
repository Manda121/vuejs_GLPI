// src/models/Category.js
import { api, parser, builder, extractValue } from '../api.js';

export class Category {
    id;
    idParent;
    levelDepth;
    nbProductsRecursive;
    active;
    idShopDefault;
    isRootCategory;
    position;
    dateAdd;
    dateUpd;
    name;
    linkRewrite;
    description;
    additionalDescription;
    metaTitle;
    metaDescription;
    metaKeywords;
    associatedCategories;
    associatedProducts;

    constructor(data = {}) {
        this.id = extractValue(data.id);
        this.idParent = extractValue(data.id_parent);
        this.levelDepth = extractValue(data.level_depth);
        this.nbProductsRecursive = extractValue(data.nb_products_recursive);
        this.active = extractValue(data.active) === '1';
        this.idShopDefault = extractValue(data.id_shop_default);
        this.isRootCategory = extractValue(data.is_root_category) === '1';
        this.position = extractValue(data.position);
        this.dateAdd = extractValue(data.date_add);
        this.dateUpd = extractValue(data.date_upd);
        this.name = extractValue(data.name);
        this.linkRewrite = extractValue(data.link_rewrite);
        this.description = extractValue(data.description);
        this.additionalDescription = extractValue(data.additional_description);
        this.metaTitle = extractValue(data.meta_title);
        this.metaDescription = extractValue(data.meta_description);
        this.metaKeywords = extractValue(data.meta_keywords);

        this.associatedCategories = [];
        this.associatedProducts = [];
        this.parseAssociations(data.associations);
    }

    parseAssociations(associations) {
        if (!associations) return;
        if (associations.categories?.category) {
            const cats = Array.isArray(associations.categories.category) ? associations.categories.category : [associations.categories.category];
            this.associatedCategories = cats.map(c => extractValue(c.id));
        }
        if (associations.products?.product) {
            const prods = Array.isArray(associations.products.product) ? associations.products.product : [associations.products.product];
            this.associatedProducts = prods.map(p => extractValue(p.id));
        }
    }

    // Getters & Setters
    getId() { return this.id; }
    setId(id) { this.id = id; }
    getIdParent() { return this.idParent; }
    setIdParent(idParent) { this.idParent = idParent; }
    getLevelDepth() { return this.levelDepth; }
    setLevelDepth(levelDepth) { this.levelDepth = levelDepth; }
    getNbProductsRecursive() { return this.nbProductsRecursive; }
    setNbProductsRecursive(nb) { this.nbProductsRecursive = nb; }
    getActive() { return this.active; }
    setActive(active) { this.active = active; }
    getIdShopDefault() { return this.idShopDefault; }
    setIdShopDefault(id) { this.idShopDefault = id; }
    getIsRootCategory() { return this.isRootCategory; }
    setIsRootCategory(isRoot) { this.isRootCategory = isRoot; }
    getPosition() { return this.position; }
    setPosition(pos) { this.position = pos; }
    getDateAdd() { return this.dateAdd; }
    setDateAdd(date) { this.dateAdd = date; }
    getDateUpd() { return this.dateUpd; }
    setDateUpd(date) { this.dateUpd = date; }
    getName() { return this.name; }
    setName(name) { this.name = name; }
    getLinkRewrite() { return this.linkRewrite; }
    setLinkRewrite(lr) { this.linkRewrite = lr; }
    getDescription() { return this.description; }
    setDescription(desc) { this.description = desc; }
    getAdditionalDescription() { return this.additionalDescription; }
    setAdditionalDescription(desc) { this.additionalDescription = desc; }
    getMetaTitle() { return this.metaTitle; }
    setMetaTitle(title) { this.metaTitle = title; }
    getMetaDescription() { return this.metaDescription; }
    setMetaDescription(desc) { this.metaDescription = desc; }
    getMetaKeywords() { return this.metaKeywords; }
    setMetaKeywords(keys) { this.metaKeywords = keys; }
    getAssociatedCategories() { return this.associatedCategories; }
    getAssociatedProducts() { return this.associatedProducts; }

    // Conversion en XML PrestaShop pour les requêtes POST/PUT
    toXml() {
        const xmlObj = {
            prestashop: {
                category: {
                    id: this.id,
                    id_parent: this.idParent,
                    active: this.active ? 1 : 0,
                    id_shop_default: this.idShopDefault,
                    is_root_category: this.isRootCategory ? 1 : 0,
                    name: { language: { '@_id': '1', '#text': this.name } },
                    link_rewrite: { language: { '@_id': '1', '#text': this.linkRewrite } },
                    description: { language: { '@_id': '1', '#text': this.description } }
                }
            }
        };
        return builder.build(xmlObj);
    }

    // Méthodes d'accès API (Active Record)
    static async getAll() {
        try {
            const response = await api.get('/categories', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.categories?.category || [];
            const list = Array.isArray(data) ? data : [data];
            return list.map(item => new Category(item));
        } catch (err) {
            console.error("Erreur Category.getAll:", err);
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/categories/${id}`);
            const jsonObj = parser.parse(response.data);
            return new Category(jsonObj?.prestashop?.category);
        } catch (err) {
            console.error(`Erreur Category.getById(${id}):`, err);
            return null;
        }
    }
}