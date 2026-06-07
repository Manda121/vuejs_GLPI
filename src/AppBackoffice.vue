<script setup>
import BackofficeHeader from './components/inc/BackofficeHeader.vue';
</script>

<template>
    <BackofficeHeader />
    <div id="app-backoffice" class="app-shell app-shell--back">
        <router-view />
    </div>
</template>