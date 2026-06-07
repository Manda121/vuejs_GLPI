<script setup>
import { ref } from 'vue';
import Ticket from '@/models/Assistances/Ticket';

const nombre_ticket = ref(0);

const tickets = ref([]);

function getNombreTicket() {
    return tickets.value.length;
}

function getNombreTicketByType(type) {
    return tickets.value.filter(ticket => ticket.type === type).length;
}
</script>

<template>
    <div>
        <p>Nombre de tickets : {{ nombre_ticket }}</p>
    </div>
</template>