import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import './assets/styles.css';

const originalFetch = window.fetch;
window.fetch = async (url, options = {}) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    options.headers = {
      ...options.headers,
      'Authorization': `Bearer ${token}`
    };
  }

  const response = await originalFetch(url, options);

  if (response.status === 401 && !url.includes('/api/auth/login')) {
    localStorage.removeItem('auth_token');
    router.push('/login');
  }

  return response;
};

const app = createApp(App);
app.use(router);
app.mount('#app');
