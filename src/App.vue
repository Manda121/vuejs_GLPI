<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import Header from '@/components/inc/Header.vue';

const route = useRoute();

</script>

<template>
    <div>
        <Header />
        <router-view />
    </div>
</template>
