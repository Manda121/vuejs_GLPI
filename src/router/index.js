import { createRouter, createWebHistory } from 'vue-router'
import AppFrontoffice from '@/AppFrontoffice.vue'
import AppBackoffice from '@/AppBackoffice.vue'
import ElementView from '@/views/frontoffice/Element/ListeElement.vue'
// import ListeElementCoutsView from '@/views/frontoffice/Element/ListeElementCouts.vue'
import ListeCategorieCost from '@/views/frontoffice/Element/ListeCategorieCost.vue'
import Home from '@/views/frontoffice/Home.vue'
import CreateTicket from '@/views/frontoffice/Ticket/CreateTicket.vue'
import ListeTicket from '@/views/backoffice/Ticket/ListeTicket.vue'
import Dashboard from '@/views/backoffice/Dashboard.vue/Dashboard.vue'
import Reinitialisation from '@/views/backoffice/Dashboard.vue/Reinitialisation.vue'
import ImportData from '@/views/backoffice/Import/ImportData.vue'
import ListeTicketFO from '@/views/frontoffice/Ticket/ListeTicket.vue'
import ColorKanban from '@/views/backoffice/Kanban/ColorKanban.vue'
import ImportMvt from '@/components/frontoffice/Ticket/ImportMvt.vue'

const routes = [
  {
    path: '/front',
    component: AppFrontoffice,
    children: [
      {
        path: 'elements',
        name: 'ListeElement',
        component: ElementView
      },
      {
        path: 'elements-couts',
        name: 'ListeElementCouts',
        component: ListeCategorieCost
      },
      {
        path: 'tickets/create',
        name: 'CreateTicket',
        component: CreateTicket
      },
      {
        path: 'tickets',
        name: 'ListeTicketFO',
        component: ListeTicketFO
      },
      {
        path: 'import',
        name: 'importmvt',
        component: ImportMvt
      },
      {
        path: '',
        name: 'home',
        component: Home
      }
    ]
  },
  {
    path: '/backoffice',
    component: AppBackoffice,
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: Dashboard
      },
      {
        path: 'tickets',
        name: 'ListeTicket',
        component: ListeTicket
      },
      {
        path: 'reinitialisation',
        name: 'Reinitialisation',
        component: Reinitialisation
      },
      {
        path: 'import',
        name: 'ImportData',
        component: ImportData
      },
      {
        path: 'Kanban',
        name: 'ColorKanban',
        component: ColorKanban
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/front'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router