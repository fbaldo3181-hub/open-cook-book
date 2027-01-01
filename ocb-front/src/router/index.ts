import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    {
      path: '/recipes/new',
      name: 'recipe-create',
      component: () => import('@/views/RecipeCreate.vue'),
    },
    {
      path: '/recipes/new/manual',
      name: 'recipe-new-manual',
      component: () => import('@/views/RecipeEdit.vue'),
    },
    {
      path: '/recipes/:id/edit',
      name: 'recipe-edit',
      component: () => import('@/views/RecipeEdit.vue'),
      props: true,
    },
    {
      path: '/recipes/:id',
      name: 'recipe',
      component: () => import('@/views/RecipeView.vue'),
      props: true,
    },
    { path: '/:pathMatch(.*)*', redirect: { name: 'home' } },
  ],
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
})

export default router