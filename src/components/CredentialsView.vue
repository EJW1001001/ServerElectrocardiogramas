<template>
  <div class="max-w-xl mx-auto">
    <div class="glass-panel border border-slate-800/40 rounded-xl p-6 shadow-xl">
      <div class="flex items-center gap-3 mb-6 border-b border-slate-800/50 pb-4">
        <div class="p-2.5 bg-indigo-950 border border-indigo-500/20 text-indigo-400 rounded-lg">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m-9 8a2 2 0 012-2m7-3a6 6 0 11-12 0 6 6 0 0112 0z" />
          </svg>
        </div>
        <div>
          <h2 class="text-lg font-bold text-slate-100 font-display">Credenciales del Servidor FTP</h2>
          <p class="text-xs text-slate-400">Administra el usuario y contraseña que utiliza el equipo médico para subir PDFs.</p>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="flex flex-col items-center justify-center py-12">
        <div class="w-8 h-8 border-4 border-slate-800 border-t-indigo-500 rounded-full animate-spin"></div>
        <p class="text-xs text-slate-500 mt-3">Cargando credenciales actuales...</p>
      </div>

      <!-- Form -->
      <form v-else @submit.prevent="updateCredentials" class="space-y-5">
        <!-- Username input -->
        <div class="space-y-1.5">
          <label class="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Usuario FTP</label>
          <input
            type="text"
            v-model="form.username"
            required
            placeholder="Ej. ecg_user"
            class="w-full px-3 py-2 rounded-lg glass-input text-sm text-slate-200 placeholder-slate-600 focus:ring-2 focus:ring-indigo-500/25"
          />
        </div>

        <!-- Password input -->
        <div class="space-y-1.5">
          <label class="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Contraseña FTP</label>
          <div class="relative">
            <input
              :type="showPassword ? 'text' : 'password'"
              v-model="form.password"
              required
              placeholder="Contraseña del servidor FTP"
              class="w-full px-3 py-2 pr-10 rounded-lg glass-input text-sm text-slate-200 placeholder-slate-600 focus:ring-2 focus:ring-indigo-500/25"
            />
            <button
              type="button"
              @click="showPassword = !showPassword"
              class="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-200 transition-colors"
            >
              <!-- Eye open / closed icons -->
              <svg v-if="showPassword" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.542 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
              </svg>
              <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </button>
          </div>
        </div>

        <div class="pt-2 flex justify-end">
          <button
            type="submit"
            :disabled="saving"
            class="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-50 text-white rounded-lg shadow-md shadow-indigo-950/20 hover:shadow-indigo-500/25 transition-all text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
            {{ saving ? 'Guardando...' : 'Guardar Credenciales' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import { showToast } from './Toast.vue';

export default {
  name: 'CredentialsView',
  setup() {
    const loading = ref(true);
    const saving = ref(false);
    const showPassword = ref(false);
    const form = ref({
      username: '',
      password: ''
    });

    const fetchCredentials = async () => {
      loading.value = true;
      try {
        const res = await fetch('/api/config/ftp');
        const data = await res.json();
        if (data.success) {
          form.value.username = data.username;
          form.value.password = data.password;
        } else {
          showToast('Error al cargar credenciales del servidor', 'error');
        }
      } catch (err) {
        showToast('Error de red al cargar credenciales', 'error');
      } finally {
        loading.value = false;
      }
    };

    const updateCredentials = async () => {
      saving.value = true;
      try {
        const res = await fetch('/api/config/ftp', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(form.value)
        });
        const data = await res.json();
        if (data.success) {
          showToast('Credenciales FTP actualizadas exitosamente', 'success');
        } else {
          showToast(data.message || 'Error al actualizar credenciales', 'error');
        }
      } catch (err) {
        showToast('Error de conexión al actualizar credenciales', 'error');
      } finally {
        saving.value = false;
      }
    };

    onMounted(fetchCredentials);

    return {
      loading,
      saving,
      showPassword,
      form,
      updateCredentials
    };
  }
};
</script>
