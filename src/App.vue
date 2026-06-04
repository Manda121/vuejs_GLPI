<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();

</script>

<template>
    <div>
        <router-view />
    </div>
</template>
