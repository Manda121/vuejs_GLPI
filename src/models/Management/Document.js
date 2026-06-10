// src/models/Management/Document.js
import {apirest} from '@/apirest'; 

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
    this.id                    = data.id                    || null;
    this.name                  = data.name                  || '';
    this.filename              = data.filename              || '';
    this.mime                  = data.mime                  || null;
    this.tag                   = data.tag                   || null;
    this.sha1sum               = data.sha1sum               || null;
    this.comment               = data.comment               || null;
    this.is_deleted            = data.is_deleted === 1 || !!data.is_deleted;
    this.date_creation         = data.date_creation         || null;
    this.date_mod              = data.date_mod              || null;
    this.filepath              = data.filepath              || null;
    this.documentcategories_id = data.documentcategories_id || 0;
    this.entities_id           = data.entities_id           || 0;
    this.users_id              = data.users_id              || 0;
    this.links                 = data.links                 || [];
  }

  /**
   * Upload une image et la lie directement à un élément GLPI en un seul appel API.
   *
   * Points clés (cf. README import images) :
   * 1. `filename[0]` — l'index [0] est obligatoire, GLPI en a besoin pour lier le binaire.
   * 2. `itemtype + items_id` dans le manifest — GLPI crée Document ET Document_Item en un
   *    seul appel, pas besoin d'un second appel séparé.
   * 3. Pas de `Content-Type` manuel — le navigateur génère le boundary multipart automatiquement.
   * 4. Header `Connection: close` — workaround d'un bug du proxy Vite : sans ça, les uploads
   *    consécutifs voient $_FILES arriver vide côté PHP.
   *
   * @param {File} file       - L'objet File à uploader (doit avoir type et name corrects)
   * @param {string} name     - Nom du document dans GLPI
   * @param {string} itemtype - Type d'élément lié (ex: 'Computer', 'Monitor'…)
   * @param {number} items_id - ID de l'élément lié
   * @returns {Promise<Document>}
   */
  static async uploadLinked(file, name, itemtype, items_id) {
    if (!file)     throw new Error("Aucun fichier fourni pour l'upload.");
    if (!itemtype) throw new Error("itemtype manquant.");
    if (!items_id) throw new Error("items_id manquant.");

    try {
      const formData = new FormData();

      // Manifest : name + itemtype + items_id → GLPI crée Document + Document_Item en un coup
      formData.append('uploadManifest', JSON.stringify({
        input: { name, itemtype, items_id },
      }));

      // `filename[0]` : l'index numérique est obligatoire pour que GLPI lie le binaire
      formData.append('filename[0]', file, file.name);

      const response = await apirest.post('/Document', formData, {
        headers: {
          // Connection: close — workaround bug proxy Vite : évite que $_FILES soit vide
          // sur les uploads consécutifs (chaque requête ferme la connexion HTTP).
          'Connection': 'close',
          // Ne PAS forcer Content-Type : le navigateur doit calculer le boundary multipart.
        },
      });

      const data = response.data || response;
      const finalData = Array.isArray(data) ? data[0] : data;

      // GLPI renvoie 200 (au lieu de 201) si le sha1 du fichier existe déjà → idempotent
      return new Document(finalData);
    } catch (error) {
      console.error("Erreur lors du téléversement vers l'API REST Document :", error);
      throw error;
    }
  }

  /**
   * Orchestre l'import complet d'une image pour un élément Global.
   * Délègue à uploadLinked() qui crée Document + Document_Item en un seul appel.
   *
   * @param {{ id: number, _itemtype: string, name: string }} element
   * @param {File} file
   * @returns {Promise<Document>}
   */
  static async importFromElement(element, file) {
    if (!element || !element.id || !element._itemtype) {
      throw new Error("L'élément fourni est invalide (id ou _itemtype manquant).");
    }
    if (!file) {
      throw new Error("Aucun fichier binaire fourni.");
    }

    return Document.uploadLinked(file, file.name, element._itemtype, element.id);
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
   * Lit les magic bytes d'un Blob pour détecter le vrai format d'image,
   * indépendamment de l'extension du fichier.
   *
   * Signatures :
   *   JPEG  → FF D8 FF            (octets 0-2)
   *   PNG   → 89 50 4E 47         (octets 0-3)
   *   GIF   → 47 49 46 38         (octets 0-3)
   *   WebP  → RIFF aux 0-3 + WEBP aux 8-11
   *
   * @param {Blob} blob
   * @returns {Promise<'jpeg'|'png'|'gif'|'webp'|null>}
   */
  static async detectImageType(blob) {
    const head  = await blob.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(head);

    if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF)
      return 'jpeg';
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47)
      return 'png';
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38)
      return 'gif';
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
     && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50)
      return 'webp';

    return null;
  }

  /**
   * Reconstitue un objet File à partir d'un ArrayBuffer extrait d'une archive ZIP.
   *
   * Utilise detectImageType() sur le contenu binaire pour corriger l'extension si
   * elle ne correspond pas à la vraie signature (GLPI valide la cohérence extension/binaire).
   * JSZip doit fournir le contenu via async('arraybuffer') pour garantir l'intégrité des
   * bytes — async('blob') peut corrompre les fichiers dont les octets dépassent 0x7F.
   *
   * @param {ArrayBuffer} arrayBuffer - Contenu brut extrait du ZIP via async('arraybuffer')
   * @param {string} filename         - Nom de fichier d'origine (avec extension)
   * @returns {Promise<File>}
   */
  static async buildFileFromBuffer(arrayBuffer, filename) {
    const blob     = new Blob([arrayBuffer]);
    const realType = await Document.detectImageType(blob);

    let finalFilename = filename;
    let mime;

    const baseName = filename.replace(/\.[^.]+$/, '');
    const lower    = filename.toLowerCase();

    if (realType === 'jpeg') {
      mime = 'image/jpeg';
      if (!lower.endsWith('.jpg') && !lower.endsWith('.jpeg')) {
        finalFilename = baseName + '.jpg';
      }
    } else if (realType === 'png') {
      mime = 'image/png';
      if (!lower.endsWith('.png')) {
        finalFilename = baseName + '.png';
      }
    } else if (realType === 'gif') {
      mime = 'image/gif';
      if (!lower.endsWith('.gif')) {
        finalFilename = baseName + '.gif';
      }
    } else if (realType === 'webp') {
      mime = 'image/webp';
      if (!lower.endsWith('.webp')) {
        finalFilename = baseName + '.webp';
      }
    } else {
      // Fallback sur l'extension déclarée
      const ext = filename.split('.').pop().toLowerCase();
      mime = MIME_TYPES[ext] || 'application/octet-stream';
    }

    return new File([arrayBuffer], finalFilename, { type: mime });
  }

  /**
   * @deprecated Utiliser buildFileFromBuffer() à la place.
   * Conservé pour compatibilité éventuelle avec du code existant.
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
   * Supprime définitivement un document par son ID (Purge le fichier et l'entrée).
   * @param {number} id
   * @param {boolean} [forcePurge=true]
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
   * @param {Function} [onProgress]
   * @returns {Promise<number>}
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