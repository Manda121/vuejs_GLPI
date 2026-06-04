// src/models/Customer.js
import { api, parser, builder, extractValue } from '../api.js';

export class Customer {
    id;
    idDefaultGroup;
    idLang;
    newsletterDateAdd;
    ipRegistrationNewsletter;
    lastPasswdGen;
    secureKey;
    deleted;
    passwd;
    lastname;
    firstname;
    email;
    idGender;
    birthday;
    newsletter;
    optin;
    website;
    company;
    siret;
    ape;
    outstandingAllowAmount;
    showPublicPrices;
    idRisk;
    maxPaymentDays;
    active;
    note;
    isGuest;
    idShop;
    idShopGroup;
    dateAdd;
    dateUpd;
    resetPasswordToken;
    resetPasswordValidity;

    associatedGroups;

    constructor(data = {}) {
        this.id = extractValue(data.id);
        this.idDefaultGroup = extractValue(data.id_default_group);
        this.idLang = extractValue(data.id_lang);
        this.newsletterDateAdd = extractValue(data.newsletter_date_add);
        this.ipRegistrationNewsletter = extractValue(data.ip_registration_newsletter);
        this.lastPasswdGen = extractValue(data.last_passwd_gen);
        this.secureKey = extractValue(data.secure_key);
        this.deleted = extractValue(data.deleted) === '1';
        this.passwd = extractValue(data.passwd);
        this.lastname = extractValue(data.lastname);
        this.firstname = extractValue(data.firstname);
        this.email = extractValue(data.email);
        this.idGender = extractValue(data.id_gender);
        this.birthday = extractValue(data.birthday);
        this.newsletter = extractValue(data.newsletter) === '1';
        this.optin = extractValue(data.optin) === '1';
        this.website = extractValue(data.website);
        this.company = extractValue(data.company);
        this.siret = extractValue(data.siret);
        this.ape = extractValue(data.ape);
        this.outstandingAllowAmount = parseFloat(extractValue(data.outstanding_allow_amount)) || 0.0;
        this.showPublicPrices = extractValue(data.show_public_prices) === '1';
        this.idRisk = extractValue(data.id_risk);
        this.maxPaymentDays = extractValue(data.max_payment_days);
        this.active = extractValue(data.active) === '1';
        this.note = extractValue(data.note);
        this.isGuest = extractValue(data.is_guest) === '1';
        this.idShop = extractValue(data.id_shop);
        this.idShopGroup = extractValue(data.id_shop_group);
        this.dateAdd = extractValue(data.date_add);
        this.dateUpd = extractValue(data.date_upd);
        this.resetPasswordToken = extractValue(data.reset_password_token);
        this.resetPasswordValidity = extractValue(data.reset_password_validity);

        this.associatedGroups = [];
        this.parseAssociations(data.associations);
    }

    parseAssociations(associations) {
        if (!associations) return;
        if (associations.groups?.group) {
            const list = Array.isArray(associations.groups.group) ? associations.groups.group : [associations.groups.group];
            this.associatedGroups = list.map(g => extractValue(g.id));
        }
    }

    getId() { return this.id; }
    setId(id) { this.id = id; }

    getFirstname() { return this.firstname; }
    setFirstname(firstname) { this.firstname = firstname; }

    getLastname() { return this.lastname; }
    setLastname(lastname) { this.lastname = lastname; }

    getEmail() { return this.email; }
    setEmail(email) { this.email = email; }

    getIsGuest() { return this.isGuest; }
    setIsGuest(isGuest) { this.isGuest = !!isGuest; }

    getAssociatedGroups() { return this.associatedGroups; }

    toXml() {
        const xmlObj = {
            prestashop: {
                customer: {
                    id: this.id,
                    id_default_group: this.idDefaultGroup,
                    id_lang: this.idLang,
                    firstname: this.firstname,
                    lastname: this.lastname,
                    email: this.email,
                    active: this.active ? 1 : 0,
                    is_guest: this.isGuest ? 1 : 0,
                    newsletter: this.newsletter ? 1 : 0,
                    optin: this.optin ? 1 : 0
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/customers', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.customers?.customer || [];
            const list = Array.isArray(data) ? data : [data];
            return list.map(item => new Customer(item));
        } catch (err) {
            console.error('Erreur Customer.getAll:', err);
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/customers/${id}`);
            const jsonObj = parser.parse(response.data);
            return new Customer(jsonObj?.prestashop?.customer);
        } catch (err) {
            console.error(`Erreur Customer.getById(${id}):`, err);
            return null;
        }
    }
}
