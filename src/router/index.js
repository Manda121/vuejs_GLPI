import { createRouter, createWebHistory } from 'vue-router'
import LoginFO from '../views/LoginFO.vue'

const routes = [
  {
    path: '/',
    name: 'loginFO',
    component: LoginFO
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