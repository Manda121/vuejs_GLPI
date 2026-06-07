<script setup>
import { ref } from 'vue';
import { UserSqlite } from '@/models/Sqlite/UserSqlite';

const password = ref('');
const reponse = defineModel();

async function login() {
    try {
        const users = await UserSqlite.getAll();

        for (const user of users) {
            if (user.password === password.value) {
                localStorage.setItem('User_password', JSON.stringify(user));
                reponse.value = user;
                return;
            }
        }
        reponse.value = null;
        alert('Mot de passe incorrect');
    } catch (error) {
        console.error('Erreur lors de la connexion :', error);
        alert('Erreur de connexion au serveur');
    }
}
</script>

<template>
    <div class="login-container">
        <h1>Connexion Backoffice</h1>
        <form @submit.prevent="login">
            <div>
                <label for="password">Mot de passe :</label>
                <input type="password" id="password" v-model="password" required />
            </div>
            <button type="submit">Se connecter</button>
        </form>
    </div>
</template>
