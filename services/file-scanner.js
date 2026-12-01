const fs = require('fs');
const path = require('path');
const config = require('../config');
const db = require('../db/database');
const { extractMetadata } = require('./metadata-extractor');

/**
 * Helper to recursively list all files in a directory.
 */
function walkSync(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      walkSync(filePath, fileList);
    } else {
      fileList.push(filePath);
    }
  }
  return fileList;
}

/**
 * Scans the STORAGE_DIR recursively, indexing new or updated PDF files.
 */
function scanInbox() {
  console.log(`[Scanner] Syncing storage directory: ${config.STORAGE_DIR}`);
  
  if (!fs.existsSync(config.STORAGE_DIR)) {
    fs.mkdirSync(config.STORAGE_DIR, { recursive: true });
  }

  const allFiles = walkSync(config.STORAGE_DIR);
  const pdfFiles = allFiles.filter(f => f.toLowerCase().endsWith('.pdf'));
  
  console.log(`[Scanner] Located ${pdfFiles.length} PDF files. Syncing database...`);
  
  const processed = [];
  const startTimer = Date.now();

  for (const filePath of pdfFiles) {
    try {
      const stats = fs.statSync(filePath);
      const filename = path.basename(filePath);
      
      // Compute relative path to isolate folders
      const relativePath = path.relative(config.STORAGE_DIR, filePath);
      const pathParts = relativePath.split(path.sep);
      
      let parentFolder = null;
      if (pathParts.length > 1) {
        parentFolder = pathParts[0]; // e.g. "mapa" or a patient ID folder
      }

      const meta = extractMetadata(filename, parentFolder);
      
      const fileData = {
        filename,
        filepath: filePath,
        folder: meta.folder,
        patient_name: meta.patient_name,
        patient_id: meta.patient_id,
        file_size: stats.size,
        mime_type: 'application/pdf',
        uploaded_by: parentFolder ? 'ftp' : 'web' // If it's in a subfolder, assume ftp; if root, web (until classified)
      };

      db.saveFile(fileData);
      processed.push(fileData);
    } catch (err) {
      console.error(`[Scanner] Failed to index ${filePath}:`, err);
    }
  }

  console.log(`[Scanner] Sync complete in ${Date.now() - startTimer}ms. Total indexed files: ${processed.length}`);
  return processed;
}

module.exports = {
  scanInbox
};
