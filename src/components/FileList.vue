<template>
  <div class="space-y-6">
    <!-- Search and Filters Section -->
    <div class="flex flex-col gap-4">
      <div class="flex flex-col sm:flex-row gap-3 items-center">
        <SearchBar />
      </div>
      <FilterPanel />
    </div>


    <!-- No Revisados Table -->
    <div>
      <div class="flex items-center gap-2 mb-3">
        <div class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></div>
        <h2 class="text-sm font-bold text-slate-300 uppercase tracking-wider">No Revisados</h2>
        <span class="text-xs text-slate-500 font-mono">({{ total }})</span>
      </div>
      <div class="glass-panel rounded-xl border border-slate-800/40 shadow-xl overflow-hidden">
        <!-- Loading Bar -->
        <div v-if="loading" class="w-full bg-slate-950 h-1 overflow-hidden relative">
          <div class="bg-indigo-500 h-full w-1/3 absolute animate-[pulse_1.5s_infinite] rounded" style="animation: loading-bar 1.5s infinite linear"></div>
        </div>

        <div class="overflow-y-auto overflow-x-auto max-h-[400px] min-h-[200px] relative scrollbar-thin">
          <table class="min-w-full divide-y divide-slate-800/50">
            <thead class="bg-slate-900 sticky top-0 z-10 font-display text-xs text-white font-semibold uppercase tracking-wider shadow-[0_1px_0_0_rgba(51,65,85,0.5)]">
              <tr>
                <th @click="toggleSort('filename')" class="px-6 py-3.5 text-left cursor-pointer hover:bg-slate-800/20 hover:text-white transition-all select-none">
                  <div class="flex items-center gap-1.5">
                    <span>Nombre Archivo</span>
                    <SortIcon column="filename" :current-by="filters.sortBy" :current-order="filters.sortOrder" />
                  </div>
                </th>
                <th @click="toggleSort('patient_name')" class="px-6 py-3.5 text-left cursor-pointer hover:bg-slate-800/20 hover:text-white transition-all select-none">
                  <div class="flex items-center gap-1.5">
                    <span>Paciente / ID</span>
                    <SortIcon column="patient_name" :current-by="filters.sortBy" :current-order="filters.sortOrder" />
                  </div>
                </th>
                <th @click="toggleSort('created_at')" class="px-6 py-3.5 text-left cursor-pointer hover:bg-slate-800/20 hover:text-white transition-all select-none">
                  <div class="flex items-center gap-1.5">
                    <span>Fecha Subida</span>
                    <SortIcon column="created_at" :current-by="filters.sortBy" :current-order="filters.sortOrder" />
                  </div>
                </th>
                <th @click="toggleSort('file_size')" class="px-6 py-3.5 text-left cursor-pointer hover:bg-slate-800/20 hover:text-white transition-all select-none">
                  <div class="flex items-center gap-1.5">
                    <span>Tamaño</span>
                    <SortIcon column="file_size" :current-by="filters.sortBy" :current-order="filters.sortOrder" />
                  </div>
                </th>
                <th class="px-6 py-3.5 text-right text-white">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/30">
              <tr v-if="files.length === 0 && !loading">
                <td colspan="5" class="px-6 py-16 text-center text-slate-500">
                  <div class="flex flex-col items-center justify-center">
                    <svg class="w-12 h-12 text-slate-700 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0a2 2 0 01-2 2H6a2 2 0 01-2-2m16 0V9a2 2 0 00-2-2H6a2 2 0 00-2 2v2m16 4h-2a2 2 0 00-2 2v1a2 2 0 01-2 2H8a2 2 0 01-2-2v-1a2 2 0 00-2-2H2" />
                    </svg>
                    <p class="text-sm font-semibold text-slate-400">No hay archivos sin revisar</p>
                    <p class="text-xs text-slate-600 mt-1">Todos los archivos han sido revisados.</p>
                  </div>
                </td>
              </tr>
              <FileRow
                v-for="file in files"
                :key="file.id"
                :file="file"
                :selected="selectedIds.includes(file.id)"
                @toggle-select="toggleSelect"
                @delete-file="askDeleteConfirmation"
                @preview-file="openPdfPreview"
                @toggle-status="toggleFileStatus"
                @rename-file="openRenameModal"
              />
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div v-if="pages > 1" class="px-6 py-4 flex items-center justify-between border-t border-slate-800/50 bg-slate-900/10">
          <div class="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <p class="text-xs text-slate-400">
              Página <span class="font-bold text-slate-300">{{ currentPage }}</span> de <span class="font-bold text-slate-300">{{ pages }}</span>
            </p>
            <nav class="relative z-0 inline-flex rounded-lg shadow-sm gap-1.5">
              <button @click="goToPage(currentPage - 1)" :disabled="currentPage === 1"
                class="relative inline-flex items-center px-2.5 py-1.5 rounded-lg border border-slate-700/30 bg-slate-800 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors disabled:opacity-50 cursor-pointer">
                Anterior
              </button>
              <button v-for="page in visiblePages" :key="page" @click="goToPage(page)"
                :class="['relative inline-flex items-center px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer', currentPage === page ? 'bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-950/20' : 'bg-slate-800 border-slate-700/30 text-slate-400 hover:text-slate-200']">
                {{ page }}
              </button>
              <button @click="goToPage(currentPage + 1)" :disabled="currentPage === pages"
                class="relative inline-flex items-center px-2.5 py-1.5 rounded-lg border border-slate-700/30 bg-slate-800 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors disabled:opacity-50 cursor-pointer">
                Siguiente
              </button>
            </nav>
          </div>
        </div>
      </div>
    </div>

    <!-- Revisados Section -->
    <div>
      <div class="flex items-center justify-between gap-2 mb-3">
        <div class="flex items-center gap-2">
          <div class="w-2 h-2 rounded-full bg-emerald-400"></div>
          <h2 class="text-sm font-bold text-slate-300 uppercase tracking-wider">Revisados</h2>
          <span class="text-xs text-slate-500 font-mono">({{ totalReviewed }})</span>
        </div>
        <button
          v-if="selectedIds.length > 0"
          @click="askDeleteSelectedConfirmation"
          class="px-3 py-1.5 text-xs font-bold text-rose-450 hover:text-white bg-rose-950/30 hover:bg-rose-600 border border-rose-500/20 hover:border-rose-500/30 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer animate-fade-in"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Limpiar Seleccionados ({{ selectedIds.length }})
        </button>
      </div>
      <div class="glass-panel rounded-xl border border-emerald-900/20 shadow-xl overflow-hidden">
        <div v-if="loadingReviewed" class="w-full bg-slate-950 h-1 overflow-hidden relative">
          <div class="bg-emerald-500 h-full w-1/3 absolute animate-[pulse_1.5s_infinite] rounded" style="animation: loading-bar 1.5s infinite linear"></div>
        </div>

        <div class="overflow-y-auto overflow-x-auto max-h-[400px] min-h-[100px] relative scrollbar-thin">
          <table class="min-w-full divide-y divide-slate-800/50">
            <thead class="bg-emerald-950 sticky top-0 z-10 font-display text-xs text-white font-semibold uppercase tracking-wider shadow-[0_1px_0_0_rgba(16,185,129,0.3)]">
              <tr>
                <th class="pl-6 py-3.5 text-left w-10">
                  <input
                    type="checkbox"
                    :checked="isAllReviewedSelected"
                    @change="toggleSelectAllReviewed"
                    class="w-4 h-4 rounded border-emerald-800 bg-slate-950 text-emerald-600 focus:ring-emerald-500 focus:ring-offset-slate-900 focus:ring-2 cursor-pointer transition-all"
                  />
                </th>
                <th class="px-6 py-3.5 text-left">Nombre Archivo</th>
                <th class="px-6 py-3.5 text-left">Paciente / ID</th>
                <th class="px-6 py-3.5 text-left">Fecha Subida</th>
                <th class="px-6 py-3.5 text-left">Tamaño</th>
                <th class="px-6 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/30">
              <tr v-if="reviewedFiles.length === 0 && !loadingReviewed">
                <td colspan="6" class="px-6 py-12 text-center text-slate-600">
                  <p class="text-xs italic">Aún no hay archivos revisados.</p>
                </td>
              </tr>
              <FileRow
                v-for="file in reviewedFiles"
                :key="file.id"
                :file="file"
                :reviewed="true"
                :selected="selectedIds.includes(file.id)"
                @toggle-select="toggleSelect"
                @delete-file="askDeleteConfirmation"
                @preview-file="openPdfPreview"
                @toggle-status="toggleFileStatus"
                @rename-file="openRenameModal"
              />
            </tbody>
          </table>
        </div>

        <!-- Reviewed Pagination -->
        <div v-if="pagesReviewed > 1" class="px-6 py-4 flex items-center justify-between border-t border-slate-800/50 bg-slate-900/10">
          <div class="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <p class="text-xs text-slate-400">
              Página <span class="font-bold text-slate-300">{{ currentPageReviewed }}</span> de <span class="font-bold text-slate-300">{{ pagesReviewed }}</span>
            </p>
            <nav class="relative z-0 inline-flex rounded-lg shadow-sm gap-1.5">
              <button @click="goToPageReviewed(currentPageReviewed - 1)" :disabled="currentPageReviewed === 1"
                class="relative inline-flex items-center px-2.5 py-1.5 rounded-lg border border-slate-700/30 bg-slate-800 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors disabled:opacity-50 cursor-pointer">
                Anterior
              </button>
              <button @click="goToPageReviewed(currentPageReviewed + 1)" :disabled="currentPageReviewed === pagesReviewed"
                class="relative inline-flex items-center px-2.5 py-1.5 rounded-lg border border-slate-700/30 bg-slate-800 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors disabled:opacity-50 cursor-pointer">
                Siguiente
              </button>
            </nav>
          </div>
        </div>
      </div>
    </div>


    <!-- Rename Modal -->
    <div v-if="showRename" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div class="glass-panel border border-slate-800/80 rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 class="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
          <svg class="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          Renombrar Archivo
        </h3>
        <input
          v-model="renameValue"
          type="text"
          class="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700/50 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition-all"
          placeholder="Nombre del archivo"
          @keyup.enter="confirmRename"
          ref="renameInput"
        />
        <div class="flex justify-end gap-2 mt-4">
          <button @click="closeRenameModal"
            class="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700/30 rounded-lg transition-all cursor-pointer">
            Cancelar
          </button>
          <button @click="confirmRename"
            class="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 border border-indigo-500/30 rounded-lg transition-all cursor-pointer">
            Guardar
          </button>
        </div>
      </div>
    </div>

    <!-- Confirmation Modal Dialog -->
    <ConfirmDialog
      :show="showConfirm"
      :message="confirmMsg"
      @confirm="onDeleteConfirm"
      @cancel="onDeleteCancel"
    />

    <!-- PDF Preview Modal -->
    <div v-if="showPreview" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div class="glass-panel border border-slate-800/80 rounded-xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-800/50 flex items-center justify-between bg-slate-900/40">
          <div class="flex items-center gap-2">
            <svg class="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span class="text-sm font-bold text-slate-800 dark:text-slate-200 truncate max-w-lg">{{ previewFile?.filename }}</span>
          </div>
          <button @click="closePdfPreview" class="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-450 hover:bg-rose-500/10 dark:hover:bg-rose-500/20 transition-all cursor-pointer" title="Cerrar vista previa">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div class="flex-1 bg-slate-950 relative">
          <iframe :src="previewUrl" class="w-full h-full border-none"></iframe>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, h } from 'vue';
import { useFiles } from '../composables/useFiles';
import SearchBar from './SearchBar.vue';
import FilterPanel from './FilterPanel.vue';
import FileRow from './FileRow.vue';
import ConfirmDialog from './ConfirmDialog.vue';
import { showToast } from './Toast.vue';

const SortIcon = {
  props: ['column', 'currentBy', 'currentOrder'],
  render() {
    const isAsc = this.currentBy === this.column && this.currentOrder === 'ASC';
    const isDesc = this.currentBy === this.column && this.currentOrder === 'DESC';
    return h('span', { class: 'inline-flex flex-col text-[10px] text-slate-500' }, [
      h('svg', { class: ['w-2.5 h-2.5', isAsc ? 'text-indigo-400' : ''], fill: 'currentColor', viewBox: '0 0 24 24' }, [h('path', { d: 'M12 3l8 8H4l8-8z' })]),
      h('svg', { class: ['w-2.5 h-2.5 -mt-0.5', isDesc ? 'text-indigo-400' : ''], fill: 'currentColor', viewBox: '0 0 24 24' }, [h('path', { d: 'M12 21l-8-8h16l-8 8z' })])
    ]);
  }
};

export default {
  name: 'FileList',
  components: { SearchBar, FilterPanel, FileRow, ConfirmDialog, SortIcon },
  setup() {
    const {
      files, reviewedFiles, total, totalReviewed, pages, pagesReviewed,
      currentPage, currentPageReviewed, loading, loadingReviewed,
      filters, fetchFiles, fetchReviewedFiles, deleteFile, updateFileStatus, renameFile,
      clearAllReviewed, deleteBulkFiles
    } = useFiles();

    const showConfirm = ref(false);
    const confirmMsg = ref('');
    const confirmCallback = ref(null);

    const showPreview = ref(false);
    const previewFile = ref(null);
    const previewUrl = ref('');

    // Rename modal
    const showRename = ref(false);
    const renameFileObj = ref(null);
    const renameValue = ref('');
    const renameInput = ref(null);

    // Selection state
    const selectedIds = ref([]);

    const toggleSelect = (id) => {
      if (selectedIds.value.includes(id)) {
        selectedIds.value = selectedIds.value.filter(i => i !== id);
      } else {
        selectedIds.value.push(id);
      }
    };

    const isAllFilesSelected = computed(() => {
      if (files.value.length === 0) return false;
      return files.value.every(f => selectedIds.value.includes(f.id));
    });

    const toggleSelectAllFiles = () => {
      if (isAllFilesSelected.value) {
        const fileIds = files.value.map(f => f.id);
        selectedIds.value = selectedIds.value.filter(id => !fileIds.includes(id));
      } else {
        files.value.forEach(f => {
          if (!selectedIds.value.includes(f.id)) {
            selectedIds.value.push(f.id);
          }
        });
      }
    };

    const isAllReviewedSelected = computed(() => {
      if (reviewedFiles.value.length === 0) return false;
      return reviewedFiles.value.every(f => selectedIds.value.includes(f.id));
    });

    const toggleSelectAllReviewed = () => {
      if (isAllReviewedSelected.value) {
        const fileIds = reviewedFiles.value.map(f => f.id);
        selectedIds.value = selectedIds.value.filter(id => !fileIds.includes(id));
      } else {
        reviewedFiles.value.forEach(f => {
          if (!selectedIds.value.includes(f.id)) {
            selectedIds.value.push(f.id);
          }
        });
      }
    };

    const openPdfPreview = (file) => {
      previewFile.value = file;
      const token = localStorage.getItem('auth_token') || '';
      previewUrl.value = `/api/files/${file.id}/download?token=${token}`;
      showPreview.value = true;
    };

    const closePdfPreview = () => {
      showPreview.value = false;
      previewFile.value = null;
      previewUrl.value = '';
    };

    const toggleSort = (column) => {
      if (filters.sortBy === column) {
        filters.sortOrder = filters.sortOrder === 'ASC' ? 'DESC' : 'ASC';
      } else {
        filters.sortBy = column;
        filters.sortOrder = 'DESC';
      }
    };

    const goToPage = (page) => {
      if (page >= 1 && page <= pages.value) {
        currentPage.value = page;
        fetchFiles();
      }
    };

    const goToPageReviewed = (page) => {
      if (page >= 1 && page <= pagesReviewed.value) {
        currentPageReviewed.value = page;
        fetchReviewedFiles();
      }
    };

    const askDeleteConfirmation = (file) => {
      confirmMsg.value = `¿Estás seguro de que deseas eliminar permanentemente el archivo "${file.filename}"? Se borrará del disco y de la base de datos.`;
      confirmCallback.value = async () => {
        const res = await deleteFile(file.id);
        if (res.success) {
          showToast(`El archivo ${file.filename} se eliminó correctamente`, 'success');
          selectedIds.value = selectedIds.value.filter(id => id !== file.id);
        } else {
          showToast(`Error al eliminar: ${res.message}`, 'error');
        }
      };
      showConfirm.value = true;
    };

    const askClearAllReviewedConfirmation = () => {
      confirmMsg.value = `¿Estás seguro de que deseas eliminar permanentemente TODOS los archivos revisados del sistema? Esta acción no se puede deshacer.`;
      confirmCallback.value = async () => {
        const res = await clearAllReviewed();
        if (res.success) {
          showToast(`Se han eliminado todos los archivos revisados`, 'success');
          selectedIds.value = [];
        } else {
          showToast(`Error al limpiar: ${res.message}`, 'error');
        }
      };
      showConfirm.value = true;
    };

    const askDeleteSelectedConfirmation = () => {
      if (selectedIds.value.length === 0) return;
      confirmMsg.value = `¿Estás seguro de que deseas eliminar permanentemente los ${selectedIds.value.length} archivos seleccionados?`;
      confirmCallback.value = async () => {
        const res = await deleteBulkFiles(selectedIds.value);
        if (res.success) {
          showToast(`Se eliminaron los archivos seleccionados correctamente`, 'success');
          selectedIds.value = [];
        } else {
          showToast(`Error al eliminar: ${res.message}`, 'error');
        }
      };
      showConfirm.value = true;
    };

    const onDeleteConfirm = async () => {
      showConfirm.value = false;
      if (confirmCallback.value) {
        await confirmCallback.value();
      }
    };

    const onDeleteCancel = () => {
      showConfirm.value = false;
      confirmCallback.value = null;
    };

    const toggleFileStatus = async (file) => {
      const newStatus = file.status === 'revisado' ? 'no_revisado' : 'revisado';
      const res = await updateFileStatus(file.id, newStatus);
      if (res.success) {
        const label = newStatus === 'revisado' ? 'Revisado' : 'No revisado';
        showToast(`Archivo movido a ${label}`, 'success');
      } else {
        showToast('Error al cambiar el estado', 'error');
      }
    };

    const openRenameModal = (file) => {
      renameFileObj.value = file;
      renameValue.value = file.filename;
      showRename.value = true;
      setTimeout(() => {
        if (renameInput.value) renameInput.value.focus();
      }, 100);
    };

    const closeRenameModal = () => {
      showRename.value = false;
      renameFileObj.value = null;
      renameValue.value = '';
    };

    const confirmRename = async () => {
      if (!renameFileObj.value) return;
      const newName = renameValue.value.trim();
      if (!newName) {
        showToast('El nombre no puede estar vacío', 'error');
        return;
      }
      if (newName === renameFileObj.value.filename) {
        closeRenameModal();
        return;
      }
      const res = await renameFile(renameFileObj.value.id, newName);
      if (res.success) {
        showToast('Archivo renombrado correctamente', 'success');
        closeRenameModal();
      } else {
        showToast(res.message || 'Error al renombrar', 'error');
      }
    };

    const visiblePages = computed(() => {
      const current = currentPage.value;
      const totalPages = pages.value;
      const delta = 2;
      const range = [];
      for (let i = Math.max(2, current - delta); i <= Math.min(totalPages - 1, current + delta); i++) {
        range.push(i);
      }
      if (current - delta > 2) range.unshift('...');
      if (current + delta < totalPages - 1) range.push('...');
      range.unshift(1);
      if (totalPages > 1) range.push(totalPages);
      return range.filter((item, index, self) => self.indexOf(item) === index);
    });

    return {
      files, reviewedFiles, total, totalReviewed, pages, pagesReviewed,
      currentPage, currentPageReviewed, loading, loadingReviewed,
      filters, showConfirm, confirmMsg, toggleSort, goToPage, goToPageReviewed,
      askDeleteConfirmation, askClearAllReviewedConfirmation, askDeleteSelectedConfirmation,
      onDeleteConfirm, onDeleteCancel, visiblePages,
      showPreview, previewFile, previewUrl, openPdfPreview, closePdfPreview,
      toggleFileStatus, showRename, renameValue, renameInput, openRenameModal, closeRenameModal, confirmRename,
      selectedIds, toggleSelect, isAllFilesSelected, toggleSelectAllFiles, isAllReviewedSelected, toggleSelectAllReviewed
    };
  }
};
</script>

<style>
@keyframes loading-bar {
  0% { left: -33%; }
  100% { left: 100%; }
}
</style>
