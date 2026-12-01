const path = require('path');
const { sanitizeFolder } = require('./paths');

/**
 * Extracts patient ID, patient name, and target folder from EKG PDF filename.
 * 
 * Rules:
 * 1. MAPA Files (contains "_MAPA" or parent folder is "mapa"):
 *    - Example: PEREZ_MORA_ANA_MAPA_EQUIPO_01_01_2026.pdf (synthetic)
 *    - patient_name: PEREZ MORA ANA
 *    - folder: mapa
 *    - patient_id: null
 * 
 * 2. SAC Report Files (standard format [PATIENT_ID]_[TIMESTAMP].pdf):
 *    - Example: X000000000N0001_20260101080000.pdf (synthetic)
 *    - patient_id: X000000000N0001
 *    - folder: X000000000N0001
 *    - patient_name: null
 * 
 * @param {string} filename - Base name of the file.
 * @param {string} [parentFolder] - Name of the parent directory if scanned.
 */
function extractMetadata(filename, parentFolder = null) {
  const ext = path.extname(filename);
  const nameWithoutExt = path.basename(filename, ext);

  let patient_name = null;
  let patient_id = null;
  let folder = parentFolder || 'inbox';

  const normalizedFolder = folder.toLowerCase();
  const isMapa = nameWithoutExt.toUpperCase().includes('_MAPA') || normalizedFolder === 'mapa';

  if (isMapa) {
    folder = 'mapa';
    const mapaIndex = nameWithoutExt.toUpperCase().indexOf('_MAPA');
    if (mapaIndex > 0) {
      const namePart = nameWithoutExt.slice(0, mapaIndex);
      patient_name = namePart.replace(/_/g, ' ').trim().toUpperCase();
    } else {
      // Fallback in case of weird prefixing
      patient_name = nameWithoutExt.replace(/_/g, ' ').trim().toUpperCase();
    }
  } else {
    // Alphanumeric patient_id prefix followed by timestamp or count
    const parts = nameWithoutExt.split('_');
    if (parts.length >= 2) {
      const lastPart = parts[parts.length - 1];
      if (/^\d{14}$/.test(lastPart)) {
        // Alphanumeric part(s) before the YYYYMMDDHHMMSS timestamp
        patient_id = parts.slice(0, -1).join('_').toUpperCase();
        folder = patient_id;
      } else {
        // Fallback for other underscore formats
        patient_id = parts[0].toUpperCase();
        folder = (parentFolder && parentFolder !== 'inbox') ? parentFolder : patient_id;
      }
    } else {
      // No underscores at all
      patient_id = nameWithoutExt.toUpperCase();
      folder = (parentFolder && parentFolder !== 'inbox') ? parentFolder : patient_id;
    }
  }

  return {
    patient_name,
    patient_id,
    folder: sanitizeFolder(folder)
  };
}

module.exports = {
  extractMetadata
};
