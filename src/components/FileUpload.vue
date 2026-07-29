<template>
  <div class="glass-panel border border-slate-800/40 rounded-xl p-5 mb-6">
    <h3 class="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-3 font-display">
      Subir Nuevos Electrocardiogramas
    </h3>
    
    <!-- Drag & Drop Zone -->
    <div
      @dragover.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="onDrop"
      @click="triggerFileSelect"
      :class="[
        'border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all duration-350',
        dragOver 
          ? 'border-indigo-500 bg-indigo-950/20' 
          : 'border-slate-800 hover:border-slate-700/60 bg-slate-900/30 hover:bg-slate-900/60'
      ]"
    >
      <input
        type="file"
        ref="fileInput"
        multiple
        class="hidden"
        @change="onFileSelected"
      />

      <div class="p-3 bg-slate-800/60 border border-slate-700/30 text-indigo-400 rounded-full mb-2">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
      </div>

      <p class="text-sm text-slate-200 font-semibold">Arrastra tus archivos aquí</p>
      <p class="text-[11px] text-slate-500 mt-1">O haz clic para abrir el explorador de archivos</p>
    </div>

    <!-- Selected Files & Upload Controls -->
    <div v-if="selectedFiles.length > 0 || uploading" class="mt-4">
      <div class="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
        <span>Archivos seleccionados ({{ selectedFiles.length }}):</span>
        <button v-if="!uploading" @click="clearSelection" class="text-rose-400 hover:text-rose-300 font-medium cursor-pointer">
          Limpiar Selección
        </button>
      </div>

      <!-- File names preview list -->
      <ul class="max-h-36 overflow-y-auto space-y-1.5 mb-3.5 text-xs text-slate-300 pr-1">
        <li v-for="(file, idx) in selectedFiles" :key="idx" class="flex items-center justify-between py-2 px-3 bg-slate-950/40 rounded border border-slate-800/40">
          <span class="truncate pr-4 font-medium text-slate-300" :title="file.name">{{ file.name }}</span>
          <span class="text-slate-500 flex-shrink-0 font-mono text-[10px]">{{ formatBytes(file.size) }}</span>
        </li>
      </ul>

      <!-- Progress bar -->
      <div v-if="uploading" class="mb-4">
        <div class="flex justify-between text-xs font-semibold text-indigo-300 mb-1 animate-slow-pulse">
          <span>Subiendo archivos a la base de datos...</span>
          <span class="font-mono">{{ progress }}%</span>
        </div>
        <div class="w-full bg-slate-950 rounded-full h-1.5 border border-slate-800/80 overflow-hidden">
          <div
            class="bg-indigo-500 h-1.5 rounded-full transition-all duration-150 shadow-[0_0_10px_rgba(99,102,241,0.5)]"
            :style="{ width: `${progress}%` }"
          ></div>
        </div>
      </div>

      <!-- Upload Button -->
      <div class="flex justify-end gap-2" v-if="!uploading">
        <button
          @click="startUpload"
          class="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white rounded-lg shadow-md shadow-indigo-950/20 hover:shadow-indigo-500/25 transition-all text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          Subir archivos
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue';
import { useUpload } from '../composables/useUpload';
import { showToast } from './Toast.vue';

export default {
  name: 'FileUpload',
  setup() {
    const dragOver = ref(false);
    const selectedFiles = ref([]);
    const fileInput = ref(null);
    
    const { uploading, progress, uploadFiles } = useUpload();

    const triggerFileSelect = () => {
      if (uploading.value) return;
      fileInput.value.click();
    };

    const onDrop = (e) => {
      if (uploading.value) return;
      dragOver.value = false;
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) {
        selectedFiles.value = [...selectedFiles.value, ...files];
      }
    };

    const onFileSelected = (e) => {
      const files = Array.from(e.target.files);
      if (files.length > 0) {
        selectedFiles.value = [...selectedFiles.value, ...files];
      }
      fileInput.value.value = '';
    };

    const clearSelection = () => {
      selectedFiles.value = [];
    };

    const startUpload = async () => {
      try {
        const count = selectedFiles.value.length;
        const res = await uploadFiles(selectedFiles.value);
        if (res && res.success) {
          showToast(`Se subieron ${count} archivo(s) correctamente`, 'success');
          clearSelection();
        }
      } catch (err) {
        showToast(err.message || 'Error durante la subida', 'error');
      }
    };

    const formatBytes = (bytes) => {
      if (bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    };

    return {
      dragOver,
      selectedFiles,
      fileInput,
      uploading,
      progress,
      triggerFileSelect,
      onDrop,
      onFileSelected,
      clearSelection,
      startUpload,
      formatBytes
    };
  }
};
</script>
