<script setup>
import ElementReset from '@/components/backoffice/Element/ElementReset.vue';
import TicketReset from '@/components/backoffice/Ticket/TicketReset.vue';
import TicketProblemReset from '@/components/backoffice/Ticket/TicketProblemReset.vue';
import TicketCostReset from '@/components/backoffice/Ticket/TicketCostReset.vue';
import ModelReset from '@/components/backoffice/Dropdowns/ModelReset.vue';
import ManufacturerReset from '@/components/backoffice/Dropdowns/ManufacturerReset.vue';
import DocumentReset from '@/components/backoffice/Document/DocumentReset.vue';
</script>

<template>
    <div>
        <h1>Reinitialisation</h1>
        <ElementReset />
        <TicketReset />
        <TicketProblemReset />
        <TicketCostReset />
        <ModelReset />
        <ManufacturerReset />
        <DocumentReset />
    </div>
</template>