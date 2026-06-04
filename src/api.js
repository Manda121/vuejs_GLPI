// src/api.js
import axios from 'axios';
import { XMLParser, XMLBuilder } from 'fast-xml-parser';

export const api = axios.create({
    baseURL: '/api',
    headers: {
        'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':')
    }
});

// Configuration pour parser le XML reçu de PrestaShop
export const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_"
});

// Configuration pour générer le XML à envoyer à PrestaShop
export const builder = new XMLBuilder({
    ignoreAttributes: false,
    format: true
});

// Utilitaire pour extraire proprement les textes ou les structures CDATA de PrestaShop
export function extractValue(field) {
    if (field === undefined || field === null) return '';
    if (typeof field === 'object') {
        if (field['#text'] !== undefined) return field['#text'];
        if (field['language']) {
            const lang = Array.isArray(field.language) ? field.language[0] : field.language;
            return typeof lang === 'object' ? (lang['#text'] || '') : lang;
        }
        return '';
    }
    return String(field);
}