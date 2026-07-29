<template>
  <div class="relative flex-1">
    <!-- Search icon -->
    <span class="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    </span>

    <!-- Search Input -->
    <input
      type="text"
      v-model="filters.search"
      placeholder="Buscar por paciente, ID, o nombre de archivo..."
      class="w-full pl-10 pr-10 py-2.5 rounded-lg glass-input text-sm text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-indigo-500/25"
    />

    <!-- Clear search text button -->
    <button
      v-if="filters.search"
      @click="filters.search = ''"
      class="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-200 transition-colors"
    >
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  </div>
</template>

<script>
import { useSearch } from '../composables/useSearch';

export default {
  name: 'SearchBar',
  setup() {
    const { filters } = useSearch();

    return {
      filters
    };
  }
};
</script>
