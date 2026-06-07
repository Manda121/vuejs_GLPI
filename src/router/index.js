import { createRouter, createWebHistory } from 'vue-router'
import ElementView from '@/views/frontoffice/Element/ListeElement.vue'
import Home from '@/views/frontoffice/Home.vue'
import CreateTicket from '@/views/frontoffice/Ticket/CreateTicket.vue'
import ListeTicket from '@/views/backoffice/Ticket/ListeTicket.vue'
import Dashboard from '@/views/backoffice/Dashboard.vue/Dashboard.vue'
import Reinitialisation from '@/views/backoffice/Dashboard.vue/Reinitialisation.vue'

const routes = [
  {
    path: '/front/elements',
    name: 'ListeElement',
    component: ElementView
  },
  {
    path: '/front/tickets/create',
    name: 'CreateTicket',
    component: CreateTicket
  },
  {
    path: '/',
    name: 'home',
    component: Home
  },
  {
    path: '/backoffice',
    name: 'Dashboard',
    component: Dashboard
  },
  {
    path: '/backoffice/tickets',
    name: 'ListeTicket',
    component: ListeTicket
  },
  {
    path: '/backoffice/reinitialisation',
    name: 'Reinitialisation',
    component: Reinitialisation
  }
  
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// router.beforeEach((to, from, next) => {
//   if (requiresBackofficeAuth(to.path) && !getUserSession()) {
//     next('/login')
//   } else {
//     next()
//   }
// })

export default router