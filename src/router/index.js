import { createRouter, createWebHistory } from 'vue-router'
import ListeComputer from '../views/ListeComputer.vue'

const routes = [
  {
    path: '/',
    name: 'ListeComputer',
    component: ListeComputer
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