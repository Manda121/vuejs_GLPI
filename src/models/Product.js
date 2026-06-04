// src/models/Product.js
import { api, parser, builder, extractValue } from '../api.js';

// Importation de tous les modèles nécessaires pour instancier les objets
import { Category } from './Category.js';
import { TaxRuleGroup } from './TaxRuleGroup.js';
import { Combination } from './Combination.js';
import { ProductOptionValue } from './ProductOptionValue.js';
import { StockAvailable } from './StockAvailable.js';
import { TaxRule } from './TaxRule.js';

export class Product {
    // 1. ATTRIBUTS
    id;
    idManufacturer;
    idSupplier;

    // OBJETS UNIQUES (Remplaceront les IDs simples)
    idCategoryDefault;
    idTaxRulesGroup;

    isNew;
    cacheDefaultAttribute;
    idDefaultImage;
    idDefaultCombination;
    positionInCategory;
    manufacturerName;
    quantity;
    type;
    idShopDefault;
    reference;
    supplierReference;
    location;
    width;
    height;
    depth;
    weight;
    quantityDiscount;
    ean13;
    isbn;
    upc;
    mpn;
    cacheIsPack;
    cacheHasAttachments;
    isVirtual;
    state;
    additionalDeliveryTimes;
    deliveryInStock;
    deliveryOutOfStock;
    productType;
    onSale;
    onlineOnly;
    ecotax;
    minimalQuantity;
    lowStockThreshold;
    lowStockAlert;
    price;
    wholesalePrice;
    unity;
    unitPrice;
    unitPriceRatio;
    additionalShippingCost;
    customizable;
    textFields;
    uploadableFiles;
    active;
    redirectType;
    idTypeRedirected;
    availableForOrder;
    availableDate;
    showCondition;
    condition;
    showPrice;
    indexed;
    visibility;
    advancedStockManagement;
    dateAdd;
    dateUpd;
    packStockType;
    metaDescription;
    metaKeywords;
    metaTitle;
    linkRewrite;
    name;
    description;
    descriptionShort;
    availableNow;
    availableLater;

    taxe_rate;

    images;
    imageUrl;

    // TABLEAUX D'OBJETS ASSOCIÉS (Contiendront de vraies instances de classes)
    associatedCategories;
    associatedImages; // Reste des IDs ou chaînes (pas de fichier Image.js fourni)
    associatedCombinations;
    associatedProductOptionValues;
    associatedStockAvailables;

    stock;

    badge;

    // 2. CONSTRUCTEUR
    constructor(data = {}) {
        this.id = extractValue(data.id);
        this.idManufacturer = extractValue(data.id_manufacturer);
        this.idSupplier = extractValue(data.id_supplier);

        this.images = extractValue(data.id_default_image);

        this.imageUrl = data.id_default_image["@_xlink:href"] || "";

        // Stockage initial des identifiants (valeurs brutes)
        this.idCategoryDefault = extractValue(data.id_category_default);
        this.idTaxRulesGroup = extractValue(data.id_tax_rules_group);

        this.isNew = extractValue(data.new);
        this.cacheDefaultAttribute = extractValue(data.cache_default_attribute);
        this.idDefaultImage = extractValue(data.id_default_image);
        this.idDefaultCombination = extractValue(data.id_default_combination);
        this.positionInCategory = extractValue(data.position_in_category);
        this.manufacturerName = extractValue(data.manufacturer_name);
        this.quantity = extractValue(data.quantity);
        this.type = extractValue(data.type);
        this.idShopDefault = extractValue(data.id_shop_default);
        this.reference = extractValue(data.reference);
        this.supplierReference = extractValue(data.supplier_reference);
        this.location = extractValue(data.location);

        this.width = parseFloat(extractValue(data.width)) || 0.0;
        this.height = parseFloat(extractValue(data.height)) || 0.0;
        this.depth = parseFloat(extractValue(data.depth)) || 0.0;
        this.weight = parseFloat(extractValue(data.weight)) || 0.0;

        this.quantityDiscount = extractValue(data.quantity_discount) === '1';
        this.ean13 = extractValue(data.ean13);
        this.isbn = extractValue(data.isbn);
        this.upc = extractValue(data.upc);
        this.mpn = extractValue(data.mpn);
        this.cacheIsPack = extractValue(data.cache_is_pack) === '1';
        this.cacheHasAttachments = extractValue(data.cache_has_attachments) === '1';
        this.isVirtual = extractValue(data.is_virtual) === '1';
        this.state = extractValue(data.state);
        this.additionalDeliveryTimes = extractValue(data.additional_delivery_times);
        this.deliveryInStock = extractValue(data.delivery_in_stock);
        this.deliveryOutOfStock = extractValue(data.delivery_out_stock);
        this.productType = extractValue(data.product_type);
        this.onSale = extractValue(data.on_sale) === '1';
        this.onlineOnly = extractValue(data.online_only) === '1';

        this.ecotax = parseFloat(extractValue(data.ecotax)) || 0.0;
        this.minimalQuantity = parseInt(extractValue(data.minimal_quantity)) || 1;
        this.lowStockThreshold = extractValue(data.low_stock_threshold);
        this.lowStockAlert = extractValue(data.low_stock_alert) === '1';
        this.price = parseFloat(extractValue(data.price)) || 0.0;
        this.wholesalePrice = parseFloat(extractValue(data.wholesale_price)) || 0.0;

        this.unity = extractValue(data.unity);
        this.unitPrice = parseFloat(extractValue(data.unit_price)) || 0.0;
        this.unitPriceRatio = parseFloat(extractValue(data.unit_price_ratio)) || 0.0;
        this.additionalShippingCost = parseFloat(extractValue(data.additional_shipping_cost)) || 0.0;

        this.customizable = extractValue(data.customizable);
        this.textFields = extractValue(data.text_fields);
        this.uploadableFiles = extractValue(data.uploadable_files);
        this.active = extractValue(data.active) === '1';
        this.redirectType = extractValue(data.redirect_type);
        this.idTypeRedirected = extractValue(data.id_type_redirected);
        this.availableForOrder = extractValue(data.available_for_order) === '1';
        this.availableDate = extractValue(data.available_date);
        this.showCondition = extractValue(data.show_condition) === '1';
        this.condition = extractValue(data.condition);
        this.showPrice = extractValue(data.show_price) === '1';
        this.indexed = extractValue(data.indexed) === '1';
        this.visibility = extractValue(data.visibility);
        this.advancedStockManagement = extractValue(data.advanced_stock_management) === '1';
        this.dateAdd = extractValue(data.date_add);
        this.dateUpd = extractValue(data.date_upd);
        this.packStockType = extractValue(data.pack_stock_type);

        this.metaDescription = extractValue(data.meta_description);
        this.metaKeywords = extractValue(data.meta_keywords);
        this.metaTitle = extractValue(data.meta_title);
        this.linkRewrite = extractValue(data.link_rewrite);
        this.name = extractValue(data.name);
        this.description = extractValue(data.description);
        this.descriptionShort = extractValue(data.description_short);
        this.availableNow = extractValue(data.available_now);
        this.availableLater = extractValue(data.available_later);

        // Listes temporaires d'IDs reçues du XML avant conversion en objets
        this.rawCategoriesIds = [];
        this.rawCombinationsIds = [];
        this.rawProductOptionValuesIds = [];
        this.rawStockAvailablesIds = [];

        this.associatedCategories = [];
        this.associatedImages = [];
        this.associatedCombinations = [];
        this.associatedProductOptionValues = [];
        this.associatedStockAvailables = [];

        this.stock = 0;

        this.taxe_rate = 0

        this.badge = this.getBadge();

        this.parseAssociations(data.associations);
    }

    parseAssociations(associations) {
        if (!associations) return;

        if (associations.categories?.category) {
            const list = Array.isArray(associations.categories.category) ? associations.categories.category : [associations.categories.category];
            this.rawCategoriesIds = list.map(c => extractValue(c.id));
        }
        if (associations.images?.image) {
            const list = Array.isArray(associations.images.image) ? associations.images.image : [associations.images.image];
            this.associatedImages = list.map(i => extractValue(i.id));
        }
        if (associations.combinations?.combination) {
            const list = Array.isArray(associations.combinations.combination) ? associations.combinations.combination : [associations.combinations.combination];
            this.rawCombinationsIds = list.map(c => extractValue(c.id));
        }
        if (associations.product_option_values?.product_option_value) {
            const list = Array.isArray(associations.product_option_values.product_option_value) ? associations.product_option_values.product_option_value : [associations.product_option_values.product_option_value];
            this.rawProductOptionValuesIds = list.map(p => extractValue(p.id));
        }
        if (associations.stock_availables?.stock_available) {
            const list = Array.isArray(associations.stock_availables.stock_available) ? associations.stock_availables.stock_available : [associations.stock_availables.stock_available];
            this.rawStockAvailablesIds = list.map(s => extractValue(s.id));
        }
    }

    // 🔄 TOUT EN OBJET : Cette méthode va remplacer TOUS les IDs par de vrais objets
    async chargerAssociations() {
        try {

            // 1. ID Catégorie par défaut -> Objet Category
            if (this.idCategoryDefault && typeof this.idCategoryDefault !== 'object') {
                const res = await Category.getById(this.idCategoryDefault);
                if (res) this.idCategoryDefault = res;
            }

            // 2. ID Groupe de taxe -> Objet TaxRuleGroup
            if (this.idTaxRulesGroup && typeof this.idTaxRulesGroup !== 'object') {
                const res = await TaxRuleGroup.getById(this.idTaxRulesGroup);
                if (res) this.idTaxRulesGroup = res;
            }

            // 3. Liste d'IDs Catégories -> Tableau d'objets Category[]
            if (this.rawCategoriesIds.length > 0 && this.associatedCategories.length === 0) {
                for (const id of this.rawCategoriesIds) {
                    const obj = await Category.getById(id);
                    if (obj) this.associatedCategories.push(obj);
                }
            }

            // 4. Liste d'IDs Déclinaisons -> Tableau d'objets Combination[]
            if (this.rawCombinationsIds.length > 0 && this.associatedCombinations.length === 0) {
                for (const id of this.rawCombinationsIds) {
                    const obj = await Combination.getById(id);
                    if (obj) this.associatedCombinations.push(obj);
                }
            }

            // 5. Liste d'IDs Valeurs d'attributs -> Tableau d'objets ProductOptionValue[]
            if (this.rawProductOptionValuesIds.length > 0 && this.associatedProductOptionValues.length === 0) {
                for (const id of this.rawProductOptionValuesIds) {
                    const obj = await ProductOptionValue.getById(id);
                    if (obj) this.associatedProductOptionValues.push(obj);
                }
            }

            // 6. Liste d'IDs Stocks -> Tableau d'objets StockAvailable[]
            if (this.rawStockAvailablesIds.length > 0 && this.associatedStockAvailables.length === 0) {
                for (const id of this.rawStockAvailablesIds) {
                    const obj = await StockAvailable.getById(id);
                    if (obj.getIdProductAttribute() == 0) {
                        this.stock += obj.getQuantity();
                    }
                    else {
                        if (obj) this.associatedStockAvailables.push(obj);
                    }
                }
            }

        } catch (err) {
            console.error(`Erreur lors de la transformation en objets du produit ${this.id}:`, err);
        }
    }

    getBadge() {
        const date_add = new Date(this.dateAdd);
        const date_now = new Date();

        const differenceEnMs = date_now - date_add;
        const differenceEnJours = differenceEnMs / (1000 * 60 * 60 * 24);

        if (differenceEnJours <= 1) {
            return 'HOT';
        } else if (differenceEnJours > 1 && differenceEnJours <= 7) {
            return 'NEW';
        } else if (differenceEnJours > 7) {
            return '';
        }
    }

    async getTaxRate(idCountryRecherche = 8) {
        try {
            // 1. On vérifie que le groupe de taxe est bien chargé sous forme d'objet
            const groupeTaxe = this.idTaxRulesGroup;
            if (!groupeTaxe || typeof groupeTaxe !== 'object') {
                console.warn("Le groupe de taxe n'est pas chargé ou n'est pas un objet.");
                return 0;
            }

            const idGroupeRecherche = groupeTaxe.getId();

            // 2. On récupère toutes les règles de taxes (TaxRule) existantes
            // (Elles contiennent déjà leur objet Tax à l'intérieur grâce à notre modification précédente)
            const toutesLesRegles = await TaxRule.getByGroup(idGroupeRecherche);

            // 3. On cherche la règle qui correspond à ce produit ET au pays demandé
            const regleTrouvee = toutesLesRegles.find(regle => {
                const groupeDeLaRegle = regle.getTaxRuleGroup();
                const idGroupeRegle = typeof groupeDeLaRegle === 'object' ? groupeDeLaRegle.getId() : groupeDeLaRegle;

                this.taxe_rate = regle.getTax() && typeof regle.getTax() === 'object' ? regle.getTax().getRate() : 0;

                // On compare les chaînes de caractères pour éviter les pièges de types (String vs Number)
                return String(idGroupeRegle) === String(idGroupeRecherche) &&
                    String(regle.getIdCountry()) === String(idCountryRecherche);
            });

            // 4. Si on a trouvé la règle, on extrait le taux (rate) depuis son objet Tax
            if (regleTrouvee && regleTrouvee.getTax() && typeof regleTrouvee.getTax() === 'object') {
                this.taxe_rate = regleTrouvee.getTax().getRate();
                return regleTrouvee.getTax().getRate();
            }

            this.taxe_rate = 0;

            return 0;
        } catch (err) {
            console.error("Erreur lors de la récupération du taux de taxe du produit :", err);
            this.taxe_rate = 0;
            return 0;
        }
    }

    getAttributs() {
        const listesAttributs = [];
        const idsVisites = new Set(); // Permet de suivre les IDs pour éviter les doublons

        // 1. On récupère d'abord toutes les valeurs d'options (ProductOptionValue) du produit
        const valeursOptions = this.getAssociatedProductOptionValues();

        // 2. On parcourt chaque valeur pour remonter jusqu'à son attribut parent
        for (let i = 0; i < valeursOptions.length; i++) {
            const optionValue = valeursOptions[i];

            // On récupère le véritable objet de l'attribut (grâce à votre modification précédente)
            const attribut = optionValue.getProductOption();

            // Si l'attribut existe bien sous forme d'objet et qu'on ne l'a pas déjà ajouté
            if (attribut && typeof attribut === 'object' && !idsVisites.has(attribut.getId())) {
                idsVisites.add(attribut.getId()); // On marque cet ID comme "déjà vu"
                listesAttributs.push(attribut);   // On ajoute le véritable objet ProductOption à notre liste
            }
        }

        return listesAttributs;
    }

    getValeursParAttribut(objetAttribut) {
        // Sécurité : si aucun attribut n'est fourni ou s'il n'a pas d'ID, on renvoie une liste vide
        if (!objetAttribut || typeof objetAttribut.getId !== 'function') {
            return [];
        }

        const idAttributRecherche = objetAttribut.getId();
        const valeursFiltrees = [];

        // 1. On récupère toutes les valeurs d'options rattachées au produit
        const toutesLesValeurs = this.getAssociatedProductOptionValues();

        // 2. On filtre pour ne garder que celles qui appartiennent à cet attribut parent
        for (let i = 0; i < toutesLesValeurs.length; i++) {
            const optionValue = toutesLesValeurs[i];
            const parentAttribut = optionValue.getProductOption();

            // Si la valeur possède un objet parent et que son ID correspond à l'attribut recherché
            if (parentAttribut && typeof parentAttribut.getId === 'function') {
                if (parentAttribut.getId() === idAttributRecherche) {
                    valeursFiltrees.push(optionValue);
                }
            }
        }

        return valeursFiltrees;
    }

    getCombinationsParAttribut(objetAttribut) {
        // Sécurité : si aucun attribut n'est fourni, on renvoie une liste vide
        if (!objetAttribut || typeof objetAttribut.getId !== 'function') {
            return [];
        }

        const idAttributRecherche = objetAttribut.getId();
        const combinationsFiltrees = [];

        // 1. Récupérer toutes les combinaisons attachées au produit actuel
        const toutesLesCombinations = this.getAssociatedCombinations();

        // 2. Parcourir chaque combinaison
        for (let i = 0; i < toutesLesCombinations.length; i++) {
            const combination = toutesLesCombinations[i];

            // On récupère la liste de ses objets ProductOptionValue réels
            const valeursOptions = combination.getAssociatedProductOptionValues();

            // 3. Vérifier si l'une de ses valeurs d'option appartient au groupe d'attribut recherché
            let correspondAAttribut = false;
            for (let j = 0; j < valeursOptions.length; j++) {
                const optionValue = valeursOptions[j];

                // On extrait le groupe d'attribut parent (ex: l'objet "Couleur") de cette valeur
                const parentAttribut = optionValue.getProductOption();

                if (parentAttribut && typeof parentAttribut.getId === 'function') {
                    if (parentAttribut.getId() === idAttributRecherche) {
                        correspondAAttribut = true;
                        break; // Un seul match suffit pour valider la combinaison
                    }
                }
            }

            // Si la combinaison correspond au filtre, on l'ajoute au tableau final
            if (correspondAAttribut) {
                combinationsFiltrees.push(combination);
            }
        }

        return combinationsFiltrees;
    }

    // 3. GETTERS & SETTERS (Style Java)
    getId() { return this.id; }
    setId(id) { this.id = id; }

    getIdCategoryDefault() { return this.idCategoryDefault; }
    setIdCategoryDefault(cat) { this.idCategoryDefault = cat; }

    getIdTaxRulesGroup() { return this.idTaxRulesGroup; }
    setTaxRulesGroup(taxe) { this.idTaxRulesGroup = taxe; }

    getTaxe() { return this.idTaxRulesGroup; }

    getImageUrl() { return this.imageUrl + '?ws_key=4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' }

    getReference() { return this.reference; }
    setReference(reference) { this.reference = reference; }

    getPrice() { return this.price; }
    setPrice(price) { this.price = parseFloat(price) || 0.0; }

    getActive() { return this.active; }
    setActive(active) { this.active = !!active; }

    getName() { return this.name; }
    setName(name) { this.name = name; }

    getLinkRewrite() { return this.linkRewrite; }
    setLinkRewrite(lr) { this.linkRewrite = lr; }

    getDescription() { return this.description; }
    setDescription(desc) { this.description = desc; }

    getDescriptionShort() { return this.descriptionShort; }
    setDescriptionShort(ds) { this.descriptionShort = ds; }

    // Getters pour les listes de vrais objets maintenant disponibles
    getAssociatedCategories() { return this.associatedCategories; }
    getAssociatedCombinations() { return this.associatedCombinations; }
    getAssociatedProductOptionValues() { return this.associatedProductOptionValues; }
    getAssociatedStockAvailables() { return this.associatedStockAvailables; }
    getAssociatedImages() { return this.associatedImages; }

    getStocks() { return this.stock; }

    toXml() {
        const idCat = typeof this.idCategoryDefault === 'object' ? this.idCategoryDefault.getId() : this.idCategoryDefault;
        const idTaxe = typeof this.idTaxRulesGroup === 'object' ? this.idTaxRulesGroup.getId() : this.idTaxRulesGroup;

        const xmlObj = {
            prestashop: {
                product: {
                    id: this.id,
                    id_category_default: idCat,
                    id_tax_rules_group: idTaxe,
                    reference: this.reference,
                    price: this.price,
                    active: this.active ? 1 : 0,
                    name: { language: { '@_id': '1', '#text': this.name } },
                    link_rewrite: { language: { '@_id': '1', '#text': this.linkRewrite } },
                    description: { language: { '@_id': '1', '#text': this.description } },
                    description_short: { language: { '@_id': '1', '#text': this.descriptionShort } }
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/products', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.products?.product || [];
            const list = Array.isArray(data) ? data : [data];

            const listeProduits = list.map(item => new Product(item));

            for (let i = 0; i < listeProduits.length; i++) {
                await listeProduits[i].chargerAssociations();
            }

            return listeProduits;
        } catch (err) {
            console.error("Erreur Product.getAll:", err);
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/products/${id}`);
            const jsonObj = parser.parse(response.data);
            const product = new Product(jsonObj?.prestashop?.product);

            await product.chargerAssociations();
            return product;
        } catch (err) {
            throw err;
        }
    }

    // Outils Simplifiés (Tri et Recherche adaptés aux objets complexes)
    static async trie(products, attribut, isCroissant) {
        try {
            if (!products || products.length === 0) return [];
            const nomGetter = 'get' + attribut.charAt(0).toUpperCase() + attribut.slice(1);

            products.sort((produitA, produitB) => {
                let valA = produitA[nomGetter]();
                let valB = produitB[nomGetter]();

                if (valA && typeof valA === 'object' && typeof valA.getName === 'function') valA = valA.getName();
                if (valB && typeof valB === 'object' && typeof valB.getName === 'function') valB = valB.getName();

                if (isCroissant === true) {
                    if (valA > valB) return 1;
                    if (valA < valB) return -1;
                    return 0;
                } else {
                    if (valA < valB) return 1;
                    if (valA > valB) return -1;
                    return 0;
                }
            });
            return products;
        } catch (err) {
            return products;
        }
    }

    static async filtrer(produits, nomColonne, valeur) {
        try {
            let resultats = [];
            if (!produits || produits.length === 0) return resultats;
            const nomGetter = 'get' + nomColonne.charAt(0).toUpperCase() + nomColonne.slice(1);

            for (let i = 0; i < produits.length; i++) {
                const produitActuel = produits[i];
                if (typeof produitActuel[nomGetter] === 'function') {
                    let valeurProduit = produitActuel[nomGetter]();

                    if (valeurProduit && typeof valeurProduit === 'object' && typeof valeurProduit.getName === 'function') {
                        valeurProduit = valeurProduit.getName();
                    }

                    // Si c'est une liste d'objets (ex: liste de catégories ou de déclinaisons)
                    if (Array.isArray(valeurProduit)) {
                        // On extrait soit les IDs soit les Noms de la liste pour chercher dedans
                        const listeValeurs = valeurProduit.map(item => {
                            if (item && typeof item === 'object') {
                                return item.getName ? item.getName().toLowerCase() : String(item.getId());
                            }
                            return String(item);
                        });

                        const correspond = listeValeurs.some(v => v.includes(String(valeur).toLowerCase()));
                        if (correspond) resultats.push(produitActuel);
                    }
                    else if (typeof valeurProduit === 'string') {
                        if (valeurProduit.toLowerCase().includes(String(valeur).toLowerCase())) {
                            resultats.push(produitActuel);
                        }
                    } else if (String(valeurProduit) === String(valeur)) {
                        resultats.push(produitActuel);
                    }
                }
            }
            return resultats;
        } catch (err) {
            return [];
        }
    }

    getPriceCombination(combination) {
        if (!combination) return null;
        const priceImpact = combination.getPrice();
        return priceImpact !== null ? this.getPrice() + priceImpact : this.getPrice();
    }

    async getPriceWithTax(combination) {
        if (!combination) return null;
        const taxeRate = await this.getTaxRate();
        console.log("Taux de taxe appliqué :", taxeRate);
        return this.getPriceCombination(combination) * (1 + taxeRate / 100);
    }
}