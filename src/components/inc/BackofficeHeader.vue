<script setup>
function logout() {
    localStorage.removeItem('User_password');
    location.reload();
}
</script>

<template>
    <header class="site-header site-header--back">
        <nav class="site-nav">
            <RouterLink to="/backoffice">Dashboard</RouterLink>
            <RouterLink to="/backoffice/tickets">Liste Tickets</RouterLink>
            <RouterLink to="/backoffice/reinitialisation">Reinitialisation</RouterLink>
            <RouterLink to="/backoffice/import">Import Données</RouterLink>
            <RouterLink to="/backoffice/import/image">Import Images</RouterLink>
            <button class="btn-logout" @click="logout">Déconnexion</button>
        </nav>
    </header>
</template>
