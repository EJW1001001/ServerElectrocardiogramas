<template>
  <div class="space-y-6">
    <div class="glass-panel border border-slate-800/40 rounded-xl p-5 shadow-xl">
      <div class="flex items-center justify-between border-b border-slate-800/50 pb-4 mb-4">
        <div class="flex items-center gap-3">
          <div class="p-2.5 bg-indigo-950 border border-indigo-500/20 text-indigo-400 rounded-lg">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
            </svg>
          </div>
          <div>
            <h2 class="text-lg font-bold text-slate-100 font-display">Registro de Actividad (Audit Logs)</h2>
            <p class="text-xs text-slate-400">Auditoría en tiempo real del servidor FTP, transferencias y cambios de configuración.</p>
          </div>
        </div>

        <button
          @click="fetchLogs"
          :disabled="loading"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 active:bg-slate-900 border border-slate-700/40 text-xs font-semibold text-slate-300 hover:text-white transition-all disabled:opacity-50 cursor-pointer"
        >
          <svg class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H18" />
          </svg>
          Refrescar
        </button>
      </div>

      <!-- Loading Bar -->
      <div v-if="loading" class="w-full bg-slate-950 h-1 overflow-hidden relative mb-4">
        <div class="bg-indigo-500 h-full w-1/3 absolute animate-[pulse_1.5s_infinite] rounded" style="animation: loading-bar 1.5s infinite linear"></div>
      </div>

      <!-- Logs Table -->
      <div class="overflow-x-auto min-h-[300px]">
        <table class="min-w-full divide-y divide-slate-800/50">
          <thead class="bg-slate-900/50 font-display text-xs text-slate-400 font-semibold uppercase tracking-wider">
            <tr>
              <th class="px-5 py-3 text-left">Fecha/Hora</th>
              <th class="px-5 py-3 text-left">Evento</th>
              <th class="px-5 py-3 text-left">IP Cliente</th>
              <th class="px-5 py-3 text-left">Descripción</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/30 text-slate-300 text-xs">
            <!-- Empty State -->
            <tr v-if="logs.length === 0 && !loading">
              <td colspan="4" class="px-5 py-12 text-center text-slate-500">
                No hay registros de actividad disponibles.
              </td>
            </tr>

            <!-- Log Rows -->
            <tr v-for="log in logs" :key="log.id" class="hover:bg-slate-800/20 transition-colors">
              <td class="px-5 py-3 whitespace-nowrap text-slate-450 font-mono text-[11px] font-medium">
                {{ formatDate(log.created_at) }}
              </td>
              <td class="px-5 py-3 whitespace-nowrap">
                <span
                  class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border"
                  :class="getBadgeClass(log.event_type)"
                >
                  {{ log.event_type }}
                </span>
              </td>
              <td class="px-5 py-3 whitespace-nowrap font-mono text-indigo-300">
                {{ log.ip || 'N/A' }}
              </td>
              <td class="px-5 py-3 text-slate-200 font-medium">
                {{ log.message }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="pages > 1" class="flex items-center justify-between border-t border-slate-800/50 pt-4 mt-4">
        <span class="text-xs text-slate-500">
          Página <span class="font-bold text-slate-400">{{ currentPage }}</span> de <span class="font-bold text-slate-400">{{ pages }}</span>
        </span>
        <div class="flex items-center gap-1">
          <button
            @click="goToPage(currentPage - 1)"
            :disabled="currentPage === 1"
            class="px-2.5 py-1.5 text-xs font-semibold rounded bg-slate-800 border border-slate-700/30 text-slate-400 hover:text-slate-200 transition-colors disabled:opacity-50 cursor-pointer"
          >
            Anterior
          </button>
          <button
            @click="goToPage(currentPage + 1)"
            :disabled="currentPage === pages"
            class="px-2.5 py-1.5 text-xs font-semibold rounded bg-slate-800 border border-slate-700/30 text-slate-400 hover:text-slate-200 transition-colors disabled:opacity-50 cursor-pointer"
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import { showToast } from './Toast.vue';

export default {
  name: 'LogsView',
  setup() {
    const logs = ref([]);
    const total = ref(0);
    const pages = ref(1);
    const currentPage = ref(1);
    const loading = ref(false);

    const fetchLogs = async () => {
      loading.value = true;
      try {
        const res = await fetch(`/api/logs?page=${currentPage.value}&limit=30`);
        const data = await res.json();
        if (data.success) {
          logs.value = data.logs || [];
          total.value = data.total || 0;
          pages.value = data.pages || 1;
        } else {
          showToast('Fallo al obtener registros de logs', 'error');
        }
      } catch (err) {
        showToast('Error de red al conectar con logs', 'error');
      } finally {
        loading.value = false;
      }
    };

    const goToPage = (page) => {
      if (page >= 1 && page <= pages.value) {
        currentPage.value = page;
        fetchLogs();
      }
    };

    const getBadgeClass = (type) => {
      switch (type) {
        case 'ftp_auth_success':
          return 'bg-emerald-950/40 border-emerald-500/20 text-emerald-400';
        case 'ftp_auth_fail':
          return 'bg-rose-950/40 border-rose-500/20 text-rose-400';
        case 'ftp_upload':
          return 'bg-indigo-950/40 border-indigo-500/20 text-indigo-400';
        case 'config_change':
          return 'bg-amber-950/40 border-amber-500/20 text-amber-455';
        case 'ftp_upload_error':
        case 'ftp_index_error':
          return 'bg-red-950/40 border-red-500/20 text-red-400';
        default:
          return 'bg-slate-900/40 border-slate-700/20 text-slate-300';
      }
    };

    const formatDate = (dateStr) => {
      if (!dateStr) return 'N/A';
      const date = new Date(dateStr.replace(' ', 'T') + 'Z');
      if (isNaN(date.getTime())) {
        return dateStr;
      }
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    };

    onMounted(fetchLogs);

    return {
      logs,
      pages,
      currentPage,
      loading,
      fetchLogs,
      goToPage,
      getBadgeClass,
      formatDate
    };
  }
};
</script>
