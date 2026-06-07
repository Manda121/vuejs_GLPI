<script setup>
import FrontofficeHeader from './components/inc/FrontofficeHeader.vue';
</script>

<template>
    <FrontofficeHeader />
    <div id="app" class="app-shell app-shell--front">
        <router-view />
    </div>
</template>
