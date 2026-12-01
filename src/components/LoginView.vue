<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-[#070b14]/90 backdrop-blur-md px-4">
    <div class="w-full max-w-md glass-panel border border-slate-800/40 rounded-2xl shadow-2xl p-8 flex flex-col gap-6">
      
      <!-- Brand Info -->
      <div class="flex flex-col items-center gap-3 text-center">
        <div class="relative flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-950/60 border border-indigo-500/30 text-indigo-400">
          <svg class="w-8 h-8 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <div>
          <h2 class="text-xl font-bold tracking-tight text-slate-100 font-display">ECG Manager</h2>
          <p class="text-xs text-slate-400 mt-1">Ingresa las credenciales del servidor para acceder al portal médico</p>
        </div>
      </div>

      <!-- Login Form -->
      <form @submit.prevent="handleLogin" class="space-y-4">
        <!-- Username -->
        <div class="space-y-1.5">
          <label class="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Usuario</label>
          <input
            type="text"
            v-model="username"
            required
            placeholder="Usuario del servidor"
            class="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm text-slate-200 placeholder-slate-600 focus:ring-2 focus:ring-indigo-500/25"
          />
        </div>

        <!-- Password -->
        <div class="space-y-1.5">
          <label class="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Contraseña</label>
          <input
            type="password"
            v-model="password"
            required
            placeholder="Contraseña del servidor"
            class="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm text-slate-200 placeholder-slate-600 focus:ring-2 focus:ring-indigo-500/25"
          />
        </div>

        <!-- Submit Button -->
        <button
          type="submit"
          :disabled="loading"
          class="w-full mt-2 py-3 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-50 text-white rounded-xl shadow-lg shadow-indigo-950/20 hover:shadow-indigo-500/25 transition-all text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <svg v-if="loading" class="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
          </svg>
          {{ loading ? 'Iniciando Sesión...' : 'Iniciar Sesión' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { showToast } from './Toast.vue';

export default {
  name: 'LoginView',
  setup() {
    const username = ref('');
    const password = ref('');
    const loading = ref(false);
    const router = useRouter();

    const handleLogin = async () => {
      loading.value = true;
      try {
        // The password is sent once; the server returns a signed, expiring session token
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username.value, password: password.value })
        });
        const data = await res.json();
        if (res.ok && data.success && data.token) {
          localStorage.setItem('auth_token', data.token);
          showToast('Sesión iniciada correctamente', 'success');
          router.push('/upload');
        } else if (res.status === 429) {
          showToast('Demasiados intentos fallidos. Intente más tarde.', 'error');
        } else {
          showToast('Usuario o contraseña incorrectos', 'error');
        }
      } catch (err) {
        showToast('Error de conexión con el servidor', 'error');
      } finally {
        loading.value = false;
      }
    };

    return {
      username,
      password,
      loading,
      handleLogin
    };
  }
};
</script>
