// src/models/Address.js
import { api, parser, builder, extractValue } from '../api.js';
import { Customer } from './Customer.js';

export class Address {
    id;
    customer;

    idManufacturer;
    idSupplier;
    idWarehouse;
    idCountry;
    idState;

    alias;
    company;
    lastname;
    firstname;
    vatNumber;
    address1;
    address2;
    postcode;
    city;
    other;
    phone;
    phoneMobile;
    dni;
    deleted;
    dateAdd;
    dateUpd;

    rawCustomerId;

    constructor(data = {}) {
        this.id = extractValue(data.id);

        this.rawCustomerId = extractValue(data.id_customer);
        this.customer = null;

        this.idManufacturer = extractValue(data.id_manufacturer);
        this.idSupplier = extractValue(data.id_supplier);
        this.idWarehouse = extractValue(data.id_warehouse);
        this.idCountry = extractValue(data.id_country);
        this.idState = extractValue(data.id_state);

        this.alias = extractValue(data.alias);
        this.company = extractValue(data.company);
        this.lastname = extractValue(data.lastname);
        this.firstname = extractValue(data.firstname);
        this.vatNumber = extractValue(data.vat_number);
        this.address1 = extractValue(data.address1);
        this.address2 = extractValue(data.address2);
        this.postcode = extractValue(data.postcode);
        this.city = extractValue(data.city);
        this.other = extractValue(data.other);
        this.phone = extractValue(data.phone);
        this.phoneMobile = extractValue(data.phone_mobile);
        this.dni = extractValue(data.dni);
        this.deleted = extractValue(data.deleted) === '1';
        this.dateAdd = extractValue(data.date_add);
        this.dateUpd = extractValue(data.date_upd);
    }

    async chargerAssociations() {
        try {
            if (this.rawCustomerId && !this.customer) {
                this.customer = await Customer.getById(this.rawCustomerId);
            }
        } catch (err) {
            console.error(`Erreur chargement associations de l'adresse ${this.id}:`, err);
        }
    }

    getId() { return this.id; }
    setId(id) { this.id = id; }

    getCustomer() { return this.customer; }
    setCustomer(customer) { this.customer = customer; }

    getIdCountry() { return this.idCountry; }
    setIdCountry(id) { this.idCountry = id; }

    getIdState() { return this.idState; }
    setIdState(id) { this.idState = id; }

    getAlias() { return this.alias; }
    setAlias(alias) { this.alias = alias; }

    getLastname() { return this.lastname; }
    setLastname(lastname) { this.lastname = lastname; }

    getFirstname() { return this.firstname; }
    setFirstname(firstname) { this.firstname = firstname; }

    getAddress1() { return this.address1; }
    setAddress1(address1) { this.address1 = address1; }

    getAddress2() { return this.address2; }
    setAddress2(address2) { this.address2 = address2; }

    getPostcode() { return this.postcode; }
    setPostcode(postcode) { this.postcode = postcode; }

    getCity() { return this.city; }
    setCity(city) { this.city = city; }

    getPhone() { return this.phone; }
    setPhone(phone) { this.phone = phone; }

    getPhoneMobile() { return this.phoneMobile; }
    setPhoneMobile(phoneMobile) { this.phoneMobile = phoneMobile; }

    toXml() {
        const idCustomer = typeof this.customer === 'object' ? this.customer?.getId() : this.rawCustomerId;

        const xmlObj = {
            prestashop: {
                address: {
                    id: this.id,
                    id_customer: idCustomer,
                    id_country: this.idCountry,
                    id_state: this.idState,
                    alias: this.alias,
                    company: this.company,
                    lastname: this.lastname,
                    firstname: this.firstname,
                    vat_number: this.vatNumber,
                    address1: this.address1,
                    address2: this.address2,
                    postcode: this.postcode,
                    city: this.city,
                    other: this.other,
                    phone: this.phone,
                    phone_mobile: this.phoneMobile,
                    dni: this.dni,
                    deleted: this.deleted ? 1 : 0
                }
            }
        };
        return builder.build(xmlObj);
    }

    static async getAll() {
        try {
            const response = await api.get('/addresses', { params: { display: 'full' } });
            const jsonObj = parser.parse(response.data);
            const data = jsonObj?.prestashop?.addresses?.address || [];
            const list = Array.isArray(data) ? data : [data];

            const addresses = list.map(item => new Address(item));
            for (let i = 0; i < addresses.length; i++) {
                await addresses[i].chargerAssociations();
            }
            return addresses;
        } catch (err) {
            console.error('Erreur Address.getAll:', err);
            return [];
        }
    }

    static async getById(id) {
        try {
            const response = await api.get(`/addresses/${id}`);
            const jsonObj = parser.parse(response.data);
            const address = new Address(jsonObj?.prestashop?.address);

            await address.chargerAssociations();
            return address;
        } catch (err) {
            console.error(`Erreur Address.getById(${id}):`, err);
            return null;
        }
    }
}
