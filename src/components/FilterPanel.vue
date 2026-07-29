<template>
  <div class="flex flex-wrap items-center gap-4 py-3 px-4 glass-panel rounded-xl border border-slate-800/40">
    
    <!-- Folder Filter -->
    <div class="flex items-center gap-2">
      <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Carpeta:</label>
      <select
        v-model="filters.folder"
        class="glass-input text-xs font-medium rounded-lg px-3 py-1.5 cursor-pointer focus:ring-2 focus:ring-indigo-500/25"
      >
        <option value="all">Todas las carpetas</option>
        <option v-for="folder in folders" :key="folder" :value="folder">
          {{ folder }}
        </option>
      </select>
    </div>

    <!-- Date Range Picker -->
    <div class="flex flex-wrap items-center gap-2">
      <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Rango de fechas:</span>
      <div class="flex items-center gap-1.5">
        <input
          type="date"
          v-model="filters.startDate"
          class="glass-input text-xs rounded-lg px-2.5 py-1 focus:ring-2 focus:ring-indigo-500/25"
        />
        <span class="text-slate-600 text-xs">a</span>
        <input
          type="date"
          v-model="filters.endDate"
          class="glass-input text-xs rounded-lg px-2.5 py-1 focus:ring-2 focus:ring-indigo-500/25"
        />
      </div>
    </div>

    <!-- Clear Filters Button -->
    <button
      v-if="hasActiveFilters"
      @click="resetSearch"
      class="ml-auto flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors cursor-pointer py-1.5 px-3 rounded-lg bg-indigo-950/40 border border-indigo-500/20"
    >
      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
      Limpiar Filtros
    </button>
  </div>
</template>

<script>
import { computed } from 'vue';
import { useFiles } from '../composables/useFiles';
import { useSearch } from '../composables/useSearch';

export default {
  name: 'FilterPanel',
  setup() {
    const { folders } = useFiles();
    const { filters, resetSearch } = useSearch();

    const hasActiveFilters = computed(() => {
      return filters.folder !== 'all' || 
             filters.startDate !== '' || 
             filters.endDate !== '' || 
             filters.search !== '';
    });

    return {
      folders,
      filters,
      resetSearch,
      hasActiveFilters
    };
  }
};
</script>
