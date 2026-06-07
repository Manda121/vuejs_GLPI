<script setup>
import { ref, reactive, onMounted } from 'vue';
import Ticket from '@/models/Assistances/Ticket.js';

// Compteur général
const totalTickets = ref(0);

// Compteurs par type (1: Incident, 2: Demande)
const ticketsByType = reactive({
    incidents: 0,
    demandes: 0
});

// Compteurs par statut (de 1 à 6)
const ticketsByStatus = reactive({
    nouveaux: 0,
    enCoursAttribues: 0,
    enCoursPlanifies: 0,
    enAttente: 0,
    resolus: 0,
    clos: 0
});

onMounted(async () => {
    try {
        // 1. Récupération de la liste brute de tous les tickets en un seul appel
        const allTickets = await Ticket.getAll();
        const tickets = Array.isArray(allTickets) ? allTickets : (allTickets.data || []);

        // 2. Assignation du nombre global
        totalTickets.value = tickets.length;

        // 3. Calcul des détails par TYPE en une seule passe
        ticketsByType.incidents = tickets.filter(t => {
            const typeId = typeof t.type === 'object' && t.type !== null ? t.type.id : t.type;
            return Number(typeId) === 1;
        }).length;

        ticketsByType.demandes = tickets.filter(t => {
            const typeId = typeof t.type === 'object' && t.type !== null ? t.type.id : t.type;
            return Number(typeId) === 2;
        }).length;

        // 4. Calcul des détails par STATUT
        tickets.forEach(t => {
            // Normalisation du statut (gère l'ID brut ou l'objet v2 { id, name })
            const statusId = typeof t.status === 'object' && t.status !== null ? t.status.id : t.status;

            switch (Number(statusId)) {
                case 1: ticketsByStatus.nouveaux++; break;
                case 2: ticketsByStatus.enCoursAttribues++; break;
                case 3: ticketsByStatus.enCoursPlanifies++; break;
                case 4: ticketsByStatus.enAttente++; break;
                case 5: ticketsByStatus.resolus++; break;
                case 6: ticketsByStatus.clos++; break;
            }
        });

    } catch (error) {
        console.error("Erreur lors du traitement des données du dashboard :", error);
    }
});
</script>

<template>
    <div class="dashboard-tickets">
        <h2>Tableau de Bord des Tickets</h2>

        <div class="kpi-main">
            <h3>Nombre total de tickets</h3>
            <p class="count-big">{{ totalTickets }}</p>
        </div>

        <div class="dashboard-grid">
            <div class="dashboard-section">
                <h3>Détails par Type</h3>
                <ul>
                    <li>
                        <span class="label">Incidents :</span>
                        <span class="badge incident">{{ ticketsByType.incidents }}</span>
                    </li>
                    <li>
                        <span class="label">Demandes :</span>
                        <span class="badge demande">{{ ticketsByType.demandes }}</span>
                    </li>
                </ul>
            </div>

            <div class="dashboard-section">
                <h3>Détails par Statut</h3>
                <ul class="status-list">
                    <li>
                        <span class="label">Nouveaux :</span>
                        <span class="count">{{ ticketsByStatus.nouveaux }}</span>
                    </li>
                    <li>
                        <span class="label">En cours (Attribués) :</span>
                        <span class="count">{{ ticketsByStatus.enCoursAttribues }}</span>
                    </li>
                    <li>
                        <span class="label">En cours (Planifiés) :</span>
                        <span class="count">{{ ticketsByStatus.enCoursPlanifies }}</span>
                    </li>
                    <li>
                        <span class="label">En attente :</span>
                        <span class="count">{{ ticketsByStatus.enAttente }}</span>
                    </li>
                    <li>
                        <span class="label">Résolus :</span>
                        <span class="count">{{ ticketsByStatus.resolus }}</span>
                    </li>
                    <li>
                        <span class="label">Clos :</span>
                        <span class="count">{{ ticketsByStatus.clos }}</span>
                    </li>
                </ul>
            </div>
        </div>
    </div>
</template>
