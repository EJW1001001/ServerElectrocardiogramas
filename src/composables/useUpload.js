import { ref } from 'vue';
import { useFiles } from './useFiles';

export function useUpload() {
  const uploading = ref(false);
  const progress = ref(0);
  const error = ref(null);
  const success = ref(false);
  const { fetchFiles, fetchStats, fetchFolders } = useFiles();

  /**
   * Uploads an array of PDF files to the Express endpoint.
   * Uses native XMLHttpRequest to calculate progress updates.
   * 
   * @param {File[]} fileList - Array of HTML5 File objects to upload.
   */
  const uploadFiles = (fileList) => {
    return new Promise((resolve, reject) => {
      if (!fileList || fileList.length === 0) {
        return resolve({ success: true, files: [] });
      }

      uploading.value = true;
      progress.value = 0;
      error.value = null;
      success.value = false;

      const formData = new FormData();
      for (const file of fileList) {
        formData.append('files', file);
      }

      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/files/upload', true);
      const token = localStorage.getItem('auth_token');
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      // Listen to progress event
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          progress.value = Math.round((event.loaded * 100) / event.total);
        }
      };

      // Listen to load event
      xhr.onload = async () => {
        uploading.value = false;
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText);
            success.value = true;
            progress.value = 100;
            
            // Refresh data in view
            await fetchFiles();
            await fetchStats();
            await fetchFolders();
            
            resolve(data);
          } catch (e) {
            error.value = 'Failed to parse upload server response.';
            reject(new Error(error.value));
          }
        } else {
          if (xhr.status === 401) {
            localStorage.removeItem('auth_token');
            window.location.assign('/login');
          }
          let errorMessage = 'Upload failed';
          try {
            const responseData = JSON.parse(xhr.responseText);
            errorMessage = responseData.message || errorMessage;
          } catch (_) {}
          
          error.value = errorMessage;
          reject(new Error(errorMessage));
        }
      };

      // Listen to network errors
      xhr.onerror = () => {
        uploading.value = false;
        error.value = 'Network error during file upload.';
        reject(new Error(error.value));
      };

      xhr.send(formData);
    });
  };

  return {
    uploading,
    progress,
    error,
    success,
    uploadFiles
  };
}
