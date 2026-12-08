import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from './stores/auth';

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/login', component: () => import('./views/LoginView.vue'), meta: { public: true } },
    { path: '/', component: () => import('./views/DashboardView.vue') },
    { path: '/diplomes', component: () => import('./views/DiplomasView.vue') },
    {
      path: '/diplomes/nouveau',
      redirect: { path: '/diplomes', query: { nouveau: '1' } },
    },
    { path: '/diplomes/:id', component: () => import('./views/DiplomaDetailView.vue') },
    { path: '/utilisateurs', component: () => import('./views/UsersView.vue') },
    { path: '/referentiels', redirect: '/referentiels/departements' },
    {
      path: '/referentiels/:kind(departements|specialites|types-diplomes|parcours)',
      component: () => import('./views/ReferenceDataView.vue'),
    },
    { path: '/etudiants', component: () => import('./views/StudentsView.vue') },
    { path: '/registre', component: () => import('./views/RegistryView.vue') },
  ],
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (!to.meta.public && !auth.isAuthenticated) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }
  if (to.path === '/login' && auth.isAuthenticated) return '/';
  return true;
});
