// src/models/Management/Document.js
import {apirest} from '@/apirest'; 
import Document_Item from '@/models/Management/Document_Item';

const SUPPORTED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'];

const MIME_TYPES = {
  png:  'image/png',
  jpg:  'image/jpeg',
  jpeg: 'image/jpeg',
  gif:  'image/gif',
  webp: 'image/webp',
  svg:  'image/svg+xml',
  bmp:  'image/bmp',
};

export default class Document {
  constructor(data = {}) {
    this.id                   = data.id                   || null;
    this.name                 = data.name                 || '';
    this.filename             = data.filename             || '';
    this.mime                 = data.mime                 || null;
    this.tag                  = data.tag                  || null;
    this.sha1sum              = data.sha1sum              || null;
    this.comment              = data.comment              || null;
    this.is_deleted           = data.is_deleted === 1 || !!data.is_deleted;
    this.date_creation        = data.date_creation        || null;
    this.date_mod             = data.date_mod             || null;
    this.filepath             = data.filepath             || null;
    this.documentcategories_id = data.documentcategories_id || 0;
    this.entities_id          = data.entities_id          || 0;
    this.users_id             = data.users_id             || 0;
    this.links                = data.links                || [];
  }

  /**
   * Upload une image vers l'API REST native de GLPI via FormData (Multipart).
   * @param {File} file - L'objet File JavaScript
   * @param {string} [name] - Le nom à attribuer au document
   * @returns {Promise<Document>}
   */
  static async upload(file, name = null) {
    if (!file) throw new Error("Aucun fichier fourni pour l'upload.");

    try {
      const formData = new FormData();

      // GLPI bug (GLPIUploadHandler.php) : si le nom de fichier fait moins de 23 caractères,
      // substr($val->name, 0, 23) capture l'extension dans le prefix, ce qui corrompt
      // moveUploadedDocument() et provoque "Invalid file type".
      // Fix : utiliser une clé FormData aléatoire suffisamment longue (>23 chars),
      // et déclarer _filename dans le manifest pour que GLPI lie correctement les deux.
      const uploadKey = `filename${Date.now()}${Math.floor(Math.random() * 1e6)}[]`;
      const documentName = name || file.name;

      // 1. Manifest avec _filename déclaré (format attendu par l'API REST GLPI)
      const manifest = {
        input: {
          name: documentName,
          _filename: [file.name],
        }
      };
      formData.append('uploadManifest', JSON.stringify(manifest));

      // 2. Fichier sous la clé aléatoire longue (évite le bug du prefix < 23 chars)
      formData.append(uploadKey, file);

      // 3. Appel sans forcer Content-Type : le navigateur gère le boundary multipart
      const response = await apirest.post('/Document', formData);

      const data = response.data || response;
      
      // L'API native lors d'une création réussie via Multipart renvoie souvent 
      // un tableau contenant l'objet ou un objet de confirmation [{ id: X, message: ... }]
      // ou directement les propriétés de la ressource.
      const finalData = Array.isArray(data) ? data[0] : data;

      return new Document(finalData);
    } catch (error) {
      console.error("Erreur lors du téléversement vers l'API REST Document :", error);
      throw error;
    }
  }

  /**
   * Orchestre l'import complet d'une image pour un élément Global :
   * 1. Upload de l'image via apirest en Multipart -> Document complet dans GLPI
   * 2. Association immédiate à l'actif via la liaison Document_Item
   *
   * @param {import('@/models/Global').Global} element - Instance Global (doit posséder id et _itemtype)
   * @param {File} file - Fichier image à lier
   * @returns {Promise<{ document: Document, document_item: any }>}
   */
  static async importFromElement(element, file) {
    if (!element || !element.id || !element._itemtype) {
      throw new Error("L'élément fourni est invalide (id ou _itemtype manquant).");
    }
    if (!file) {
      throw new Error("Aucun fichier binaire fourni.");
    }

    // Étape 1 : Upload natif multipart
    const document = await Document.upload(file);

    if (!document || !document.id) {
      throw new Error("L'API REST n'a pas pu générer un ID de document valide.");
    }

    // Étape 2 : Création de la relation Document ↔ Élément Actif
    const document_item = await Document_Item.create(document.id, element.id, element._itemtype);

    return { document, document_item };
  }

  /**
   * Vérifie si l'extension d'un fichier fait partie des images supportées.
   * @param {string} filename
   * @returns {boolean}
   */
  static isSupportedImage(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    return SUPPORTED_EXTENSIONS.includes(ext);
  }

  /**
   * Reconstitue un objet File à partir d'un Blob extrait d'une archive ZIP.
   * @param {Blob} blob
   * @param {string} filename
   * @returns {File}
   */
  static buildFileFromBlob(blob, filename) {
    const ext  = filename.split('.').pop().toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    return new File([blob], filename, { type: mime });
  }

  /**
   * Récupère la totalité des documents enregistrés via l'API REST.
   * @returns {Promise<Document[]>}
   */
  static async getAll() {
    try {
      const response = await apirest.get('/Document');
      const raw = Array.isArray(response) ? response : (response.data || []);
      return raw.map(d => new Document(d));
    } catch (error) {
      console.error('Erreur lors de la récupération des documents (getAll) :', error);
      return [];
    }
  }

  /**
   * Récupère la fiche d'un document spécifique par son identifiant unique.
   * @param {number} id
   * @returns {Promise<Document>}
   */
  static async getById(id) {
    try {
      const response = await apirest.get(`/Document/${id}`);
      const data = response.data || response;
      return new Document(data);
    } catch (error) {
      console.error(`Erreur lors de la récupération du document ID ${id} :`, error);
      throw error;
    }
  }

  /**
   * Supprime définitivement un document par son ID (Purge).
   * @param {number} id - L'identifiant du document à supprimer
   * @param {boolean} [forcePurge=true] - True pour effacer complètement du serveur
   * @returns {Promise<boolean>}
   */
  /**
   * Supprime définitivement un document par son ID (Purge le fichier et l'entrée).
   * @param {number} id - L'identifiant du document
   * @param {boolean} [forcePurge=true] - True pour effacer le fichier physique du serveur GLPI
   * @returns {Promise<boolean>}
   */
  static async delete(id, forcePurge = true) {
    try {
      const queryParam = forcePurge ? '?force_purge=true' : '';
      await apirest.delete(`/Document/${id}${queryParam}`);
      return true;
    } catch (error) {
      console.error(`Erreur lors de la suppression du document ID ${id} :`, error);
      throw error;
    }
  }

  /**
   * Réinitialise (efface et purge) tous les documents un par un.
   * @param {Function} [onProgress] - Callback optionnel pour suivre la progression du traitement
   */
  static async resetAll(onProgress = null) {
    const documents = await this.getAll();
    let current = 0;
    for (const doc of documents) {
      try {
        await this.delete(doc.id, true);
      } catch (err) {
        console.error(`Échec de la suppression du document ${doc.id}`);
      }
      current++;
      if (onProgress) onProgress(current, documents.length);
    }
    return documents.length;
  }
}