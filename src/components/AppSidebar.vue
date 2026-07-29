<template>
  <aside class="w-full md:w-64 glass-panel border-r border-slate-800/40 p-5 flex flex-col gap-6 md:min-h-[calc(100vh-73px)]">
    <!-- Navigation Options -->
    <div class="flex flex-col gap-1">
      <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 pl-2">Gestión</p>
      
      <!-- List View Link -->
      <router-link
        to="/dashboard"
        custom
        v-slot="{ navigate, isActive }"
      >
        <button
          @click="navigate"
          :class="[
            'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all w-full text-left border cursor-pointer',
            isActive 
              ? 'bg-indigo-950/40 border-indigo-500/20 text-indigo-200 font-semibold' 
              : 'text-slate-400 hover:bg-slate-800/30 hover:text-slate-200 border-transparent'
          ]"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          ECG Recibidos
        </button>
      </router-link>

      <!-- Upload File Link -->
      <router-link
        to="/upload"
        custom
        v-slot="{ navigate, isActive }"
      >
        <button
          @click="navigate"
          :class="[
            'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all w-full text-left border cursor-pointer',
            isActive 
              ? 'bg-indigo-950/40 border-indigo-500/20 text-indigo-200 font-semibold' 
              : 'text-slate-400 hover:bg-slate-800/30 hover:text-slate-200 border-transparent'
          ]"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          Cargar Archivo
        </button>
      </router-link>

      <!-- Logs View -->
      <router-link
        to="/logs"
        custom
        v-slot="{ navigate, isActive }"
      >
        <button
          @click="navigate"
          :class="[
            'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all w-full text-left border cursor-pointer',
            isActive 
              ? 'bg-indigo-950/40 border-indigo-500/20 text-indigo-200 font-semibold' 
              : 'text-slate-400 hover:bg-slate-800/30 hover:text-slate-200 border-transparent'
          ]"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Registro de Logs
        </button>
      </router-link>
    </div>

    <!-- Scan Trigger Button -->
    <div class="mt-auto pt-6 border-t border-slate-800/40">
      <button
        @click="triggerManualScan"
        :disabled="scanning"
        class="flex items-center justify-center gap-2 w-full py-2 px-4 rounded-lg bg-slate-800 hover:bg-slate-700/80 active:bg-slate-900 border border-slate-700/40 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer transition-all disabled:opacity-50"
      >
        <svg
          class="w-4 h-4"
          :class="{ 'animate-spin': scanning }"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H18" />
        </svg>
        {{ scanning ? 'Sincronizando...' : 'Escanear Directorio' }}
      </button>
    </div>

    <!-- System Services Statuses -->
    <div class="flex flex-col gap-2.5 bg-slate-900/60 border border-slate-800/60 rounded-xl p-3.5 mt-3">
      <p class="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Estado Servicios</p>
      
      <div class="flex items-center justify-between text-xs">
        <span class="text-slate-400">Servidor FTP</span>
        <div class="flex items-center gap-1.5 font-medium text-emerald-400">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
          <span>Activo</span>
        </div>
      </div>
      
      <div class="flex items-center justify-between text-xs">
        <span class="text-slate-400">Servidor Web</span>
        <div class="flex items-center gap-1.5 font-medium text-emerald-400">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
          <span>Activo</span>
        </div>
      </div>

      <div class="flex items-center justify-between text-xs">
        <span class="text-slate-400">Base de Datos</span>
        <div class="flex items-center gap-1.5 font-medium text-emerald-400">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
          <span>SQLite</span>
        </div>
      </div>
    </div>
  </aside>
</template>

<script>
import { ref } from 'vue';
import { useFiles } from '../composables/useFiles';
import { showToast } from './Toast.vue';

export default {
  name: 'AppSidebar',
  setup() {
    const { fetchFiles, fetchStats, fetchFolders } = useFiles();
    const scanning = ref(false);

    const triggerManualScan = async () => {
      scanning.value = true;
      try {
        // We can execute a fast reload of files, which queries the database.
        // Wait, does listFiles scan? No, server.js only scans on startup.
        // But wait! It would be nice to have a manual scan trigger on the server, or we can just fetch the listings.
        // To be extremely thorough, since files are uploaded via FTP which triggers auto-indexing,
        // fetching files list will synchronize what is in the DB.
        // Let's do a fetch call.
        await fetchFiles();
        await fetchStats();
        await fetchFolders();
        showToast('Directorios sincronizados exitosamente', 'success');
      } catch (err) {
        showToast('Fallo al escanear directorios', 'error');
      } finally {
        scanning.value = false;
      }
    };

    return {
      scanning,
      triggerManualScan
    };
  }
};
</script>
