<script setup>
import { ref } from 'vue'
import { CostSqlite } from '@/models/Sqlite/CostSqlite.js'
import { ReouvertureSqlite } from '@/models/Sqlite/ReouvertureSqlite.js'
import Ticket from '@/models/Assistances/Ticket'
import { apisqlite } from '@/apisqlite.js'
import { MvtSqlite } from '@/models/Sqlite/MvtSqlite'
import Loading from '@/components/inc/Loading.vue'

const headers = ref([]);
const csvRows = ref([]);

const loading = ref(false);

const id_ticket_add = ref();
const valeur_add = ref(5);
const mvt_add = ref();

const emit = defineEmits([
    /** Émis avec le CostSqlite créé après validation */
    'saved'
])

function parseDecimal(value) {
    if (!value && value !== 0) return 0;
    return parseFloat(value) || 0;
}

function onFileChange(event) {
    const file = event.target.files[0];
    if (!file) { hasFile.value = false; return; }

    const reader = new FileReader();
    reader.onload = (e) => {
        const text = e.target.result;
        const lines = text.split(/\r?\n/).filter(line => line.trim());
        if (lines.length === 0) return;

        headers.value = lines[0].split(',').map(h => h.trim());
        csvRows.value = [];

        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.trim());
            const row = {};
            headers.value.forEach((h, idx) => { row[h] = values[idx] || ''; });
            csvRows.value.push(row);
        }
    };
    //   console.log('csv ', csvRows);
    //   console.log('header ', headers);
    reader.readAsText(file, 'UTF-8');
}

async function runImport() {
    loading.value = true;

    if (csvRows.value.length === 0) {
        return;
    }

    for (let i = 0; i < csvRows.value.length; i++) {
        const row = csvRows.value[i];
        try {
            const ticketNum = parseInt(row.ticket);
            // const mvt = parseInt(row.mvt);
            const valeur = Number(row.valeur);

            console.log('vita parse: ', ticketNum, valeur);

            console.log('parse: ', valeur);

            if (row.mvt == 'open') {
                // const nouveauCout = await ReouvertureSqlite.create(ticketNum, valeur);
                await MvtSqlite.Reouverture(ticketNum, valeur);
                // console.log('reouverture: ', valeur);
                await _appliquerChangementStatut(ticketNum, 2);

            } else if (row.mvt == 'cancel') {
                // await annuler(ticketNum);
                await MvtSqlite.Annuler(ticketNum);
                await _appliquerChangementStatut(ticketNum, 2);

            } else if (row.mvt == 'close') {
                // await close(ticket.value, row.valeur);
                // const payload = {
                //     id_ticket: Number(ticketNum),
                //     cost: parseFloat(valeur)
                // }
                // console.log('65 - ', payload);
                // const data = await apisqlite.post('/costs', payload)
                // console.log('mvt: ', row.mvt);
                // console.log('data: ', data)
                await MvtSqlite.create(ticketNum, valeur, 'supercost');
                await _appliquerChangementStatut(ticketNum, 6);
            }

        } catch (error) {
            console.log(error);
        }
    }
    emit('saved', true)
    loading.value = false;
}

async function _appliquerChangementStatut(ticket_id, nouveauStatut) {
    try {

        const ticket = await Ticket.getById(ticket_id);
        console.log('updating ', ticket);
        await ticket.update({ id: ticket.id, status: nouveauStatut })
        // ticket.status = nouveauStatut
    } catch (err) {
        console.error(err)
    }
}

async function close(ticket_id, valeur) {

    console.log('closing');

    // if (isNaN(valeur) || valeur < 0) {
    //   erreur.value = 'Veuillez saisir un montant valide (≥ 0).'
    //   return
    // }

    //   console.log("closing");

    try {
        const nouveauCout = await CostSqlite.create(ticket_id, valeur)
    } catch (err) {
        console.error('[AddCostPopup] Erreur lors de la création du coût :', err)
        erreur.value = 'Impossible d\'enregistrer le coût. Vérifiez la connexion à l\'API SQLite.'
    }
}

async function annuler(ticket_id) {

    try {
        const couts = await CostSqlite.getAll();

        console.log(couts);

        let cout = null;

        for (let i = 0; i < couts.length; i++) {
            // console.log('cout id ticket: ', couts[i].id_ticket);
            // console.log('ticket id: ', ticket.value.id);
            if (couts[i].id_ticket == ticket_id)
                cout = couts[i];
        }
        await CostSqlite.deleteById(cout.id);

    } catch (err) {
        console.error('[RemoveCostPopup] Erreur lors de la création du coût :', err)
        erreur.value = 'Impossible d\'enregistrer le coût. Vérifiez la connexion à l\'API SQLite.'
    }
}

function ajouter() {

    const lines = "ticket,mvt,valeur";

    headers.value = lines.split(',').map(h => h.trim());
    csvRows.value = [];

        const row = {
            ticket: id_ticket_add.value,
            valeur: valeur_add.value,
            mvt: mvt_add.value
        };
        csvRows.value.push(row);
    
    console.log('csv ', csvRows);
    console.log('header ', headers);
}

</script>

<template>
    <div class="import-section">
        <Loading v-if="loading" message="Chargement en cours…" />
        <div class="import-section__header">
            <div>
                <h3>Import MVT</h3>
            </div>
        </div>

        id_ticket: <input type="text" placeholder="id du ticket" v-model="id_ticket_add">
        valeur: <input type="number" v-model="valeur_add">
        mvt: <select name="mvt" id="" v-model="mvt_add">
            <option value="open">open</option>
            <option value="close">close</option>
            <option value="cancel">cancel</option>
        </select>

        <button @click="ajouter">ajouter</button>
        <button @click="runImport">importer</button>

        <div class="file-upload">
            <label class="file-label">
                <input type="file" accept=".csv" @change="onFileChange" />
            </label>
            <button @click="runImport">importer</button>
        </div>

    </div>
</template>