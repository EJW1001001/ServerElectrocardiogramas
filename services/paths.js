const path = require('path');

/**
 * Helpers that keep every file operation inside STORAGE_DIR.
 * File names come from uploads, FTP clients and the rename form, so they
 * must never be trusted to build paths directly.
 */

const INVALID_CHARS = /[\u0000-\u001f<>:"|?*]/;

/** Returns a safe base filename or null if it is not acceptable. */
function sanitizeFilename(name) {
  if (typeof name !== 'string') return null;
  const base = path.basename(name.replace(/\\/g, '/')).trim();
  if (!base || base === '.' || base === '..' || base.length > 255) return null;
  if (INVALID_CHARS.test(base)) return null;
  return base;
}

/** Folder names are derived from file names: keep them to a safe charset. */
function sanitizeFolder(folder) {
  const cleaned = String(folder || '').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 100);
  return cleaned && !/^_+$/.test(cleaned) ? cleaned : 'inbox';
}

/** Resolves path segments under baseDir and throws if the result escapes it. */
function resolveInside(baseDir, ...segments) {
  const base = path.resolve(baseDir);
  const target = path.resolve(base, ...segments);
  if (target !== base && !target.startsWith(base + path.sep)) {
    const err = new Error('Invalid path');
    err.status = 400;
    throw err;
  }
  return target;
}

module.exports = { sanitizeFilename, sanitizeFolder, resolveInside };
