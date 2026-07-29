<template>
  <tr :class="['hover:bg-slate-800/40 border-b border-slate-800/50 transition-colors', reviewed ? 'bg-emerald-950/5' : '']">
    <!-- Selection Checkbox -->
    <td v-if="reviewed" class="pl-6 py-4 whitespace-nowrap text-sm w-10">
      <input
        type="checkbox"
        :checked="selected"
        @change="$emit('toggle-select', file.id)"
        class="w-4 h-4 rounded border-slate-700 bg-slate-900 text-indigo-650 focus:ring-indigo-500 focus:ring-offset-slate-900 focus:ring-2 cursor-pointer transition-all"
      />
    </td>

    <!-- Filename -->
    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-200">
      <div class="flex items-center gap-2 max-w-[200px] sm:max-w-xs md:max-w-sm lg:max-w-md">
        <svg class="w-5 h-5 text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
        <span class="truncate" :title="file.filename">{{ file.filename }}</span>
      </div>
    </td>

    <!-- Patient Details -->
    <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-300">
      <div class="flex flex-col">
        <span v-if="file.patient_name" class="font-semibold text-slate-200 text-xs tracking-wide">
          {{ file.patient_name }}
        </span>
        <span v-else-if="file.patient_id" class="font-mono text-xs text-indigo-300 bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-500/10 w-max">
          ID: {{ file.patient_id }}
        </span>
        <span v-else class="text-slate-500 italic text-xs">Desconocido</span>
      </div>
    </td>

    <!-- Date Uploaded -->
    <td class="px-6 py-4 whitespace-nowrap text-xs text-slate-400 font-medium">
      {{ formatDate(file.created_at) }}
    </td>

    <!-- File Size -->
    <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-400 font-mono">
      {{ formatBytes(file.file_size) }}
    </td>

    <!-- Actions -->
    <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
      <div class="flex items-center justify-end gap-2">

        <!-- Toggle Review Status -->
        <button
          @click="$emit('toggle-status', file)"
          :class="[
            'p-1.5 rounded-lg border transition-all cursor-pointer',
            reviewed
              ? 'bg-amber-950/60 hover:bg-amber-600 text-amber-400 hover:text-white border-amber-500/20 hover:border-amber-500/30'
              : 'bg-emerald-950/60 hover:bg-emerald-600 text-emerald-400 hover:text-white border-emerald-500/20 hover:border-emerald-500/30'
          ]"
          :title="reviewed ? 'Marcar como no revisado' : 'Marcar como revisado'"
        >
          <svg v-if="reviewed" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
        </button>

        <!-- View Inline (Modal) -->
        <button
          @click="$emit('preview-file', file)"
          class="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/30 transition-all cursor-pointer"
          title="Vista previa"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </button>

        <!-- Rename -->
        <button
          @click="$emit('rename-file', file)"
          class="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/30 transition-all cursor-pointer"
          title="Renombrar"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>

        <!-- Download Direct -->
        <a
          :href="`/api/files/${file.id}/download?download=true&token=${authToken}`"
          class="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/30 transition-all"
          title="Descargar"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
        </a>

        <!-- Delete Action -->
        <button
          @click="$emit('delete-file', file)"
          class="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/20 hover:border-rose-500/30 cursor-pointer transition-all"
          title="Eliminar"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </td>
  </tr>
</template>

<script>
export default {
  name: 'FileRow',
  props: {
    file: {
      type: Object,
      required: true
    },
    reviewed: {
      type: Boolean,
      default: false
    },
    selected: {
      type: Boolean,
      default: false
    }
  },
  emits: ['delete-file', 'toggle-status', 'rename-file', 'toggle-select'],
  setup() {
    const formatBytes = (bytes) => {
      if (bytes === undefined || bytes === null || bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    };

    const formatDate = (dateStr) => {
      if (!dateStr) return 'N/A';
      const date = new Date(dateStr.replace(' ', 'T') + 'Z');
      if (isNaN(date.getTime())) {
        return dateStr;
      }
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const authToken = localStorage.getItem('auth_token') || '';

    return {
      formatBytes,
      formatDate,
      authToken
    };
  }
};
</script>
