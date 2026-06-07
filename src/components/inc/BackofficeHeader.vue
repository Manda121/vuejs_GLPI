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
            <button class="btn-logout" @click="logout">Déconnexion</button>
        </nav>
    </header>
</template>
