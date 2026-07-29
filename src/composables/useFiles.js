import { ref, reactive, watch } from 'vue';

// Shared state (Singleton pattern)
const files = ref([]);
const reviewedFiles = ref([]);
const total = ref(0);
const totalReviewed = ref(0);
const pages = ref(1);
const pagesReviewed = ref(1);
const currentPage = ref(1);
const currentPageReviewed = ref(1);
const loading = ref(false);
const loadingReviewed = ref(false);
const folders = ref([]);
const stats = ref({
  totalFiles: 0,
  totalSize: 0,
  lastUpload: null,
  uploadedToday: 0
});

const filters = reactive({
  folder: 'all',
  search: '',
  startDate: '',
  endDate: '',
  sortBy: 'created_at',
  sortOrder: 'DESC'
});

export function useFiles() {
  const fetchFiles = async () => {
    loading.value = true;
    try {
      const queryParams = new URLSearchParams({
        page: currentPage.value.toString(),
        limit: '20',
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
        folder: filters.folder,
        search: filters.search,
        startDate: filters.startDate,
        endDate: filters.endDate,
        status: 'no_revisado'
      });

      const res = await fetch(`/api/files?${queryParams.toString()}`);
      if (!res.ok) throw new Error('Failed to load files');
      const data = await res.json();
      
      files.value = data.files || [];
      total.value = data.total || 0;
      pages.value = data.pages || 1;
    } catch (err) {
      console.error('[Composable useFiles] fetchFiles error:', err);
    } finally {
      loading.value = false;
    }
  };

  const fetchReviewedFiles = async () => {
    loadingReviewed.value = true;
    try {
      const queryParams = new URLSearchParams({
        page: currentPageReviewed.value.toString(),
        limit: '20',
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
        folder: filters.folder,
        search: filters.search,
        startDate: filters.startDate,
        endDate: filters.endDate,
        status: 'revisado'
      });

      const res = await fetch(`/api/files?${queryParams.toString()}`);
      if (!res.ok) throw new Error('Failed to load reviewed files');
      const data = await res.json();
      
      reviewedFiles.value = data.files || [];
      totalReviewed.value = data.total || 0;
      pagesReviewed.value = data.pages || 1;
    } catch (err) {
      console.error('[Composable useFiles] fetchReviewedFiles error:', err);
    } finally {
      loadingReviewed.value = false;
    }
  };

  const fetchFolders = async () => {
    try {
      const res = await fetch('/api/files/folders');
      if (!res.ok) throw new Error('Failed to load folders');
      const data = await res.json();
      if (data.success) {
        folders.value = data.folders || [];
      }
    } catch (err) {
      console.error('[Composable useFiles] fetchFolders error:', err);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      if (!res.ok) throw new Error('Failed to load stats');
      const data = await res.json();
      if (data.success) {
        stats.value = data.stats;
      }
    } catch (err) {
      console.error('[Composable useFiles] fetchStats error:', err);
    }
  };

  const deleteFile = async (id) => {
    try {
      const res = await fetch(`/api/files/${id}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to delete file');
      const data = await res.json();
      if (data.success) {
        await fetchFiles();
        await fetchReviewedFiles();
        await fetchStats();
        await fetchFolders();
        return { success: true };
      }
      return { success: false, message: data.message || 'Unknown error' };
    } catch (err) {
      console.error('[Composable useFiles] deleteFile error:', err);
      return { success: false, message: err.message };
    }
  };

  const updateFileStatus = async (id, status) => {
    try {
      const res = await fetch(`/api/files/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error('Failed to update status');
      const data = await res.json();
      if (data.success) {
        await fetchFiles();
        await fetchReviewedFiles();
        return { success: true };
      }
      return { success: false, message: data.message || 'Unknown error' };
    } catch (err) {
      console.error('[Composable useFiles] updateFileStatus error:', err);
      return { success: false, message: err.message };
    }
  };

  const renameFile = async (id, newFilename) => {
    try {
      const res = await fetch(`/api/files/${id}/rename`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: newFilename })
      });
      if (!res.ok) throw new Error('Failed to rename file');
      const data = await res.json();
      if (data.success) {
        await fetchFiles();
        await fetchReviewedFiles();
        return { success: true };
      }
      return { success: false, message: data.message || 'Unknown error' };
    } catch (err) {
      console.error('[Composable useFiles] renameFile error:', err);
      return { success: false, message: err.message };
    }
  };

  const clearAllReviewed = async () => {
    try {
      const res = await fetch('/api/files/reviewed', {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to clear reviewed files');
      const data = await res.json();
      if (data.success) {
        await fetchFiles();
        await fetchReviewedFiles();
        await fetchStats();
        await fetchFolders();
        return { success: true };
      }
      return { success: false, message: data.message || 'Unknown error' };
    } catch (err) {
      console.error('[Composable useFiles] clearAllReviewed error:', err);
      return { success: false, message: err.message };
    }
  };

  const deleteBulkFiles = async (ids) => {
    try {
      const res = await fetch('/api/files/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids })
      });
      if (!res.ok) throw new Error('Failed to delete files in bulk');
      const data = await res.json();
      if (data.success) {
        await fetchFiles();
        await fetchReviewedFiles();
        await fetchStats();
        await fetchFolders();
        return { success: true };
      }
      return { success: false, message: data.message || 'Unknown error' };
    } catch (err) {
      console.error('[Composable useFiles] deleteBulkFiles error:', err);
      return { success: false, message: err.message };
    }
  };


  // Trigger search refetches
  watch(
    () => [filters.folder, filters.startDate, filters.endDate, filters.sortBy, filters.sortOrder],
    () => {
      currentPage.value = 1;
      currentPageReviewed.value = 1;
      fetchFiles();
      fetchReviewedFiles();
    }
  );

  // Debounce search typing
  let searchTimeout;
  watch(
    () => filters.search,
    () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        currentPage.value = 1;
        currentPageReviewed.value = 1;
        fetchFiles();
        fetchReviewedFiles();
      }, 350);
    }
  );

  return {
    files,
    reviewedFiles,
    total,
    totalReviewed,
    pages,
    pagesReviewed,
    currentPage,
    currentPageReviewed,
    loading,
    loadingReviewed,
    folders,
    stats,
    filters,
    fetchFiles,
    fetchReviewedFiles,
    fetchFolders,
    fetchStats,
    deleteFile,
    updateFileStatus,
    renameFile,
    clearAllReviewed,
    deleteBulkFiles
  };
}
