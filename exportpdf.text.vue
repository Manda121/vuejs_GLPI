<template>
  <div class="page-container">
    
    <div class="actions-bar">
      <button @click="generatePDF" :disabled="isGenerating" class="btn-pdf">
        <span v-if="isGenerating">Génération en cours...</span>
        <span v-else>📥 Télécharger la Facture (PDF)</span>
      </button>
    </div>

    <div ref="invoiceContent" class="invoice-box">
      
      <div class="invoice-header">
        <div class="company-logo">
          <h2>MaSuperEntreprise</h2>
          <p>123 Rue du Code, 75000 Paris</p>
        </div>
        <div class="invoice-meta">
          <h1>FACTURE</h1>
          <p><strong>N° :</strong> FAC-2026-0042</p>
          <p><strong>Date :</strong> 26 mai 2026</p>
        </div>
      </div>

      <hr class="separator" />

      <div class="client-info">
        <h3>Facturé à :</h3>
        <p><strong>Jean Dupont</strong></p>
        <p>456 Avenue de VueJS, 69000 Lyon</p>
      </div>

      <table class="invoice-table">
        <thead>
          <tr>
            <th>Description</th>
            <th class="text-right">Quantité</th>
            <th class="text-right">Prix Unitaire</th>
            <th class="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Développement d'un composant Vue.js</td>
            <td class="text-right">1</td>
            <td class="text-right">500.00 €</td>
            <td class="text-right">500.00 €</td>
          </tr>
          <tr>
            <td>Configuration et intégration de html2pdf.js</td>
            <td class="text-right">1</td>
            <td class="text-right">150.00 €</td>
            <td class="text-right">150.00 €</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td colspan="2"></td>
            <td class="text-right font-bold">Total HT :</td>
            <td class="text-right font-bold">650.00 €</td>
          </tr>
        </tfoot>
      </table>

      <div class="invoice-footer">
        <p>Merci pour votre confiance !</p>
        <p class="terms">Conditions de paiement : à réception de facture.</p>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import html2pdf from 'html2pdf.js';

// Référence vers l'élément HTML à capturer
const invoiceContent = ref(null);

// État pour désactiver le bouton pendant la génération
const isGenerating = ref(false);

const generatePDF = () => {
  isGenerating.value = true;

  // Options de configuration pour html2pdf.js
  const options = {
    margin:       15, // Marges de 15mm tout autour du document
    filename:     'facture-FAC-2026-0042.pdf',
    image:        { type: 'jpeg', quality: 0.98 },
    html2canvas:  { 
      scale: 2,         // Améliore grandement la netteté des textes
      useCORS: true     // Optionnel : utile si vous affichez des images stockées ailleurs
    },
    jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };

  // Exécution de la conversion et du téléchargement
  html2pdf()
    .set(options)
    .from(invoiceContent.value)
    .save()
    .then(() => {
      // Une fois terminé, on réactive le bouton
      isGenerating.value = false;
    })
    .catch((error) => {
      console.error('Erreur lors de la génération du PDF :', error);
      isGenerating.value = false;
    });
};
</script>

<style scoped>
/* Styles généraux pour l'interface */
.page-container {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  max-width: 800px;
  margin: 30px auto;
  padding: 0 20px;
}

.actions-bar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 20px;
}

.btn-pdf {
  background-color: #42b883; /* Vert Vue.js */
  color: white;
  border: none;
  padding: 12px 20px;
  font-size: 16px;
  font-weight: bold;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-pdf:hover:not(:disabled) {
  background-color: #35495e;
}

.btn-pdf:disabled {
  background-color: #95a5a6;
  cursor: not-allowed;
}

/* Styles appliqués à la Facture (et qui seront visibles sur le PDF) */
.invoice-box {
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 40px;
  color: #2d3748;
}

.invoice-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.invoice-header h1 {
  margin: 0;
  color: #42b883;
}

.separator {
  border: 0;
  border-top: 2px solid #edf2f7;
  margin: 30px 0;
}

.client-info {
  margin-bottom: 30px;
}

.invoice-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 40px;
}

.invoice-table th {
  background-color: #f7fafc;
  border-bottom: 2px solid #edf2f7;
  padding: 12px;
  text-align: left;
}

.invoice-table td {
  border-bottom: 1px solid #edf2f7;
  padding: 12px;
}

.text-right { text-align: right !important; }
.font-bold { font-weight: bold; }

.invoice-footer {
  text-align: center;
  margin-top: 50px;
  font-size: 14px;
  color: #718096;
}

.terms {
  font-style: italic;
  margin-top: 10px;
}
</style>