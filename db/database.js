const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const config = require('../config');
const { resolveInside } = require('../services/paths');

// Open database connection
const db = new Database(config.DB_PATH);

// Run migration schema if initializing
const schemaPath = path.join(__dirname, 'schema.sql');
if (fs.existsSync(schemaPath)) {
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  // Split by semicolons and run each statement individually to handle ALTER TABLE gracefully
  const statements = schemaSql.split(';').map(s => s.trim()).filter(s => s.length > 0);
  for (const stmt of statements) {
    try {
      db.exec(stmt);
    } catch (err) {
      // Ignore "duplicate column" errors from ALTER TABLE migrations
      if (!err.message.includes('duplicate column')) {
        console.error('[DB] Migration error:', err.message);
      }
    }
  }
}

/**
 * Saves or updates a file record in the database.
 */
function saveFile({
  filename,
  filepath,
  folder,
  patient_name = null,
  patient_id = null,
  file_size,
  mime_type = 'application/pdf',
  uploaded_by = 'ftp'
}) {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO files (
      filename, filepath, folder, patient_name, patient_id, file_size, mime_type, uploaded_by, status, updated_at
    ) VALUES (
      @filename, @filepath, @folder, @patient_name, @patient_id, @file_size, @mime_type, @uploaded_by, 'no_revisado', CURRENT_TIMESTAMP
    )
  `);

  return stmt.run({
    filename,
    filepath,
    folder,
    patient_name,
    patient_id,
    file_size,
    mime_type,
    uploaded_by
  });
}

/**
 * Gets a file by ID.
 */
function getFileById(id) {
  return db.prepare('SELECT * FROM files WHERE id = ?').get(id);
}

/**
 * Deletes a file record by ID.
 */
function deleteFileById(id) {
  return db.prepare('DELETE FROM files WHERE id = ?').run(id);
}

/**
 * Lists files with pagination, sorting, search, and filters.
 */
function listFiles({
  page = 1,
  limit = 20,
  sortBy = 'created_at',
  sortOrder = 'DESC',
  folder = null,
  search = null,
  startDate = null,
  endDate = null,
  status = null
}) {
  let query = 'SELECT * FROM files';
  let countQuery = 'SELECT COUNT(*) as count FROM files';
  const conditions = [];
  const params = [];

  if (folder && folder !== 'all') {
    conditions.push('folder = ?');
    params.push(folder);
  }

  if (search) {
    conditions.push('(filename LIKE ? OR patient_name LIKE ? OR patient_id LIKE ?)');
    const likeParam = `%${search}%`;
    params.push(likeParam, likeParam, likeParam);
  }

  if (startDate) {
    conditions.push("datetime(created_at, 'localtime') >= datetime(?)");
    params.push(`${startDate} 00:00:00`);
  }

  if (endDate) {
    conditions.push("datetime(created_at, 'localtime') <= datetime(?)");
    params.push(`${endDate} 23:59:59`);
  }

  if (status && status !== 'all') {
    conditions.push('status = ?');
    params.push(status);
  }

  if (conditions.length > 0) {
    const whereClause = ' WHERE ' + conditions.join(' AND ');
    query += whereClause;
    countQuery += whereClause;
  }

  // Validate sorting parameters to prevent SQL injection
  const allowedSortColumns = ['created_at', 'filename', 'patient_name', 'patient_id', 'file_size', 'folder'];
  const finalSortBy = allowedSortColumns.includes(sortBy) ? sortBy : 'created_at';
  const finalSortOrder = String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  query += ` ORDER BY ${finalSortBy} ${finalSortOrder}`;

  // Pagination bounds
  const offset = (page - 1) * limit;
  query += ' LIMIT ? OFFSET ?';
  const queryParams = [...params, limit, offset];

  const files = db.prepare(query).all(...queryParams);
  const totalResult = db.prepare(countQuery).get(...params);
  const total = totalResult ? totalResult.count : 0;

  return {
    files,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page
  };
}

/**
 * Gets aggregated statistics.
 */
function getStats() {
  const totalResult = db.prepare('SELECT COUNT(*) as count, SUM(file_size) as size FROM files').get();
  const lastUpload = db.prepare('SELECT filename, created_at FROM files ORDER BY created_at DESC LIMIT 1').get();
  
  // Calculate files uploaded today in local timezone
  const todayResult = db.prepare(`
    SELECT COUNT(*) as count 
    FROM files 
    WHERE date(created_at, 'localtime') = date('now', 'localtime')
  `).get();

  return {
    totalFiles: totalResult ? totalResult.count : 0,
    totalSize: totalResult && totalResult.size ? totalResult.size : 0,
    lastUpload: lastUpload ? { filename: lastUpload.filename, created_at: lastUpload.created_at } : null,
    uploadedToday: todayResult ? todayResult.count : 0
  };
}

/**
 * Gets unique folders currently stored in the system.
 */
function getDistinctFolders() {
  const rows = db.prepare("SELECT DISTINCT folder FROM files WHERE folder IS NOT NULL AND folder != '' ORDER BY folder ASC").all();
  return rows.map(r => r.folder);
}

/**
 * Retrieves a configuration value by key.
 */
function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : null;
}

/**
 * Sets or updates a configuration value.
 */
function setSetting(key, value) {
  return db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
}

/**
 * Updates the status of a file (pending/completed).
 */
function updateFileStatus(id, status) {
  return db.prepare('UPDATE files SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, id);
}

/**
 * Renames a file on disk and updates the database record.
 */
function renameFile(id, newFilename) {
  const file = db.prepare('SELECT * FROM files WHERE id = ?').get(id);
  if (!file) return null;

  const oldDir = path.dirname(file.filepath);
  // Throws if the new name would place the file outside the storage directory
  const newFilepath = resolveInside(config.STORAGE_DIR, path.relative(config.STORAGE_DIR, oldDir), newFilename);

  if (file.filepath !== newFilepath) {
    if (fs.existsSync(newFilepath)) {
      throw new Error('Ya existe un archivo con ese nombre en la misma carpeta');
    }
    if (fs.existsSync(file.filepath)) {
      fs.renameSync(file.filepath, newFilepath);
    }
  }

  db.prepare('UPDATE files SET filename = ?, filepath = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newFilename, newFilepath, id);
  return db.prepare('SELECT * FROM files WHERE id = ?').get(id);
}

/**
 * Logs a system event.
 */
function addLog(event_type, message, ip = null) {
  return db.prepare('INSERT INTO logs (event_type, message, ip) VALUES (?, ?, ?)').run(event_type, message, ip);
}

/**
 * Lists logs with pagination.
 */
function listLogs({ page = 1, limit = 50 }) {
  page = Math.max(1, parseInt(page, 10) || 1);
  limit = Math.min(500, Math.max(1, parseInt(limit, 10) || 50));
  const offset = (page - 1) * limit;
  const logs = db.prepare('SELECT * FROM logs ORDER BY created_at DESC LIMIT ? OFFSET ?').all(limit, offset);
  const totalResult = db.prepare('SELECT COUNT(*) as count FROM logs').get();
  const total = totalResult ? totalResult.count : 0;
  return {
    logs,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page
  };
}

module.exports = {
  db,
  saveFile,
  getFileById,
  deleteFileById,
  listFiles,
  getStats,
  getDistinctFolders,
  getSetting,
  setSetting,
  addLog,
  listLogs,
  updateFileStatus,
  renameFile
};
