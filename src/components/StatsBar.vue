<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
    <!-- Stat 1: Total Files -->
    <div class="glass-panel rounded-xl p-5 border border-slate-800/40 relative overflow-hidden group hover:border-slate-700/60 transition-colors">
      <div class="absolute right-0 top-0 -mr-6 -mt-6 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl group-hover:bg-indigo-500/10 transition-colors"></div>
      <div class="flex items-center gap-4">
        <div class="p-3 bg-indigo-950 border border-indigo-500/20 text-indigo-400 rounded-lg">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Archivos</p>
          <h3 class="text-2xl font-bold text-slate-100 font-display mt-0.5">{{ stats.totalFiles }}</h3>
        </div>
      </div>
    </div>

    <!-- Stat 2: Total Size -->
    <div class="glass-panel rounded-xl p-5 border border-slate-800/40 relative overflow-hidden group hover:border-slate-700/60 transition-colors">
      <div class="absolute right-0 top-0 -mr-6 -mt-6 w-24 h-24 bg-violet-500/5 rounded-full blur-xl group-hover:bg-violet-500/10 transition-colors"></div>
      <div class="flex items-center gap-4">
        <div class="p-3 bg-violet-950 border border-violet-500/20 text-violet-400 rounded-lg">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
          </svg>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tamaño en Disco</p>
          <h3 class="text-2xl font-bold text-slate-100 font-display mt-0.5">{{ formatBytes(stats.totalSize) }}</h3>
        </div>
      </div>
    </div>

    <!-- Stat 3: Uploaded Today -->
    <div class="glass-panel rounded-xl p-5 border border-slate-800/40 relative overflow-hidden group hover:border-slate-700/60 transition-colors">
      <div class="absolute right-0 top-0 -mr-6 -mt-6 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl group-hover:bg-emerald-500/10 transition-colors"></div>
      <div class="flex items-center gap-4">
        <div class="p-3 bg-emerald-950 border border-emerald-500/20 text-emerald-400 rounded-lg">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Subidos Hoy</p>
          <h3 class="text-2xl font-bold text-slate-100 font-display mt-0.5">{{ stats.uploadedToday }}</h3>
        </div>
      </div>
    </div>

    <!-- Stat 4: Last Upload -->
    <div class="glass-panel rounded-xl p-5 border border-slate-800/40 relative overflow-hidden group hover:border-slate-700/60 transition-colors">
      <div class="absolute right-0 top-0 -mr-6 -mt-6 w-24 h-24 bg-amber-500/5 rounded-full blur-xl group-hover:bg-amber-500/10 transition-colors"></div>
      <div class="flex items-center gap-4">
        <div class="p-3 bg-amber-950 border border-amber-500/20 text-amber-400 rounded-lg">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Último Envío</p>
          <h4 v-if="stats.lastUpload" class="text-slate-100 font-medium text-sm truncate mt-1" :title="stats.lastUpload.filename">
            {{ stats.lastUpload.filename }}
          </h4>
          <p v-if="stats.lastUpload" class="text-[10px] text-slate-400 font-medium truncate mt-0.5">
            {{ formatDate(stats.lastUpload.created_at) }}
          </p>
          <h3 v-else class="text-2xl font-bold text-slate-100 font-display mt-0.5">N/A</h3>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { useFiles } from '../composables/useFiles';

export default {
  name: 'StatsBar',
  setup() {
    const { stats } = useFiles();

    const formatBytes = (bytes) => {
      if (bytes === undefined || bytes === null || bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const formatDate = (dateStr) => {
      if (!dateStr) return 'N/A';
      // dateStr is saved in ISO format by SQLite
      const date = new Date(dateStr.replace(' ', 'T') + 'Z'); // Convert to local Date object
      if (isNaN(date.getTime())) {
        return dateStr;
      }
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return {
      stats,
      formatBytes,
      formatDate
    };
  }
};
</script>
