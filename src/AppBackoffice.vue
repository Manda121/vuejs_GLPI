<script setup>
import { ref, watch } from 'vue';
import BackofficeHeader from './components/inc/BackofficeHeader.vue';
import Login from './components/backoffice/Login/Login.vue';

const show_loggin = ref(localStorage.getItem('User_password') === null);

const user = ref(null);

watch(user, (newUser) => {
    if (newUser) {
        location.reload();
    }
});
</script>

<template>
    <BackofficeHeader v-if="!show_loggin" />
    <div id="app-backoffice" class="app-shell app-shell--back" v-if="!show_loggin">
        <router-view />
    </div>

    <div v-else>
        <Login v-model="user"/>
    </div>
</template>