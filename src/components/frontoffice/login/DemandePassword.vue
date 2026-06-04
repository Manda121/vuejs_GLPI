<script setup>
import { ref } from 'vue';
import axios from 'axios';
import { XMLParser } from 'fast-xml-parser';
import bcrypt from 'bcryptjs';

import Loading from '../../inc/Loading.vue';
import Wargning from '../../inc/Warning.vue';
import Error from '../../inc/Error.vue';

import { useRouter } from 'vue-router';
import { setUserSession } from '@/utils/backStorage';
import { TaxRule } from '@/models/TaxRule.js';

import RemoveStock from '../stock/RemoveStock.vue';

const router = useRouter();

const email = ref('notiavinamandaniaina@gmail.com');
const password = ref('eval@Mai05');
const loading = ref(false);
const error = ref(null);
const warning = ref(false);

const loged = ref(false);

const show = defineModel(true);

const parser = new XMLParser({
    textNodeName: "_text"
});

const api = axios.create({
    baseURL: '/api',
    headers: {
        'Authorization': 'Basic ' + btoa('4XZXKK1Y8MMXSCYUMHJZ8J26JUY4W8TB' + ':'),
        'Content-Type': 'application/xml'
    }
});

const Login = async () => {
    loading.value = true;
    error.value = null;
    try {
        const response = await api.get('/employees', {
            params: { 'display': 'full' }
        });

        const jsonObj = parser.parse(response.data);
        const data = jsonObj?.prestashop?.employees?.employee;
        const listeEmployees = Array.isArray(data) ? data : [data];

        const user = listeEmployees.find(emp => emp.email === email.value);

        if (user) {
            const validPassword = bcrypt.compareSync(password.value, user.passwd);

            if (validPassword) {
                setUserSession(user);
                // show.value = false;
                loged.value = true;
                console.log("Succès !");
            } else {
                error.value = "Mot de passe incorrect.";
            }
        } else {
            error.value = "Utilisateur non trouvé.";
        }

    } catch (err) {
        error.value = "Erreur de connexion.";
    } finally {
        loading.value = false;
    }
}

function Fermer() {
    localStorage.removeItem('stock_remove_report');
    localStorage.removeItem('stock_add_report');
    localStorage.removeItem('quantite');
    localStorage.removeItem('quantiteadd');
    show.value = false;
}

</script>

<template>
    <div class="login-page" v-if="!loged">
        <button @click="Fermer()">fermer</button>
        <Loading v-if="loading" message="Connexion..." />
        <Error :error="error" v-if="error" />
        <!-- <input type="email" name="email" v-model="email" placeholder="email"><br> -->
        <input type="password" name="password" v-model="password" placeholder="password"><br>
        <button @click="Login" :disabled="loading">se connecter</button>
    </div>
    <div v-else class="popop">
        <button @click="show = false">fermer</button>
        <RemoveStock />
    </div>
</template>

<style scoped>
.popop {
    position: absolute;
}
</style>