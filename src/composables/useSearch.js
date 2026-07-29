import { useFiles } from './useFiles';

/**
 * Composable for search-related functionality.
 * Integrates search input filters with the global useFiles store.
 */
export function useSearch() {
  const { filters } = useFiles();

  /**
   * Resets all search filters back to default settings.
   */
  const resetSearch = () => {
    filters.search = '';
    filters.folder = 'all';
    filters.startDate = '';
    filters.endDate = '';
    filters.sortBy = 'created_at';
    filters.sortOrder = 'DESC';
  };

  return {
    filters,
    resetSearch
  };
}
