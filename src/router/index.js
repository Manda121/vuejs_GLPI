import { createRouter, createWebHistory } from 'vue-router'
import ElementView from '@/views/frontoffice/Element/ListeElement.vue'
import Home from '@/views/frontoffice/Home.vue'
import CreateTicket from '@/views/frontoffice/Ticket/CreateTicket.vue'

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