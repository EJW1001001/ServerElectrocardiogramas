import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  {
    path: '/',
    redirect: '/upload'
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('./components/FileList.vue')
  },
  {
    path: '/credentials',
    name: 'Credentials',
    component: () => import('./components/CredentialsView.vue')
  },
  {
    path: '/logs',
    name: 'Logs',
    component: () => import('./components/LogsView.vue')
  },
  {
    path: '/upload',
    name: 'Upload',
    component: () => import('./components/FileUpload.vue')
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('./components/LoginView.vue')
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('auth_token');
  if (to.path !== '/login' && !token) {
    next('/login');
  } else if (to.path === '/login' && token) {
    next('/upload');
  } else {
    next();
  }
});

export default router;
