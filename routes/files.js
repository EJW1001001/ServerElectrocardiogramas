const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const config = require('../config');
const db = require('../db/database');
const crypto = require('crypto');
const { extractMetadata } = require('../services/metadata-extractor');
const { sanitizeFilename, resolveInside } = require('../services/paths');

// Uploads are written to a temporary directory with a random name and only
// moved into STORAGE_DIR after the original name has been validated.
const UPLOAD_TMP_DIR = path.join(config.STORAGE_DIR, '.uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(UPLOAD_TMP_DIR, { recursive: true });
    cb(null, UPLOAD_TMP_DIR);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.tmp`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: config.MAX_UPLOAD_MB * 1024 * 1024, files: 50 },
  fileFilter: (req, file, cb) => {
    const name = sanitizeFilename(file.originalname);
    const isPdf = name && name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      const err = new Error(`Solo se permiten archivos PDF: ${file.originalname}`);
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  }
});

function parseId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * GET /api/files - Paginated, filtered, sorted files
 */
router.get('/', (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const sortBy = req.query.sortBy || 'created_at';
    const sortOrder = String(req.query.sortOrder || 'DESC');
    const folder = req.query.folder || null;
    const search = req.query.search || null;
    const startDate = req.query.startDate || null;
    const endDate = req.query.endDate || null;
    const status = req.query.status || null;

    const data = db.listFiles({
      page,
      limit,
      sortBy,
      sortOrder,
      folder,
      search,
      startDate,
      endDate,
      status
    });

    res.json(data);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/folders - List of distinct folders
 */
router.get('/folders', (req, res, next) => {
  try {
    const folders = db.getDistinctFolders();
    res.json({ success: true, folders });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/files/reviewed - Delete all files with status = 'revisado'
 */
router.delete('/reviewed', (req, res, next) => {
  try {
    const reviewedFiles = db.db.prepare("SELECT * FROM files WHERE status = 'revisado'").all();
    
    for (const file of reviewedFiles) {
      if (fs.existsSync(file.filepath)) {
        fs.unlinkSync(file.filepath);
      }
      const folderPath = path.dirname(file.filepath);
      if (folderPath !== config.STORAGE_DIR && fs.existsSync(folderPath)) {
        const filesInFolder = fs.readdirSync(folderPath);
        if (filesInFolder.length === 0) {
          fs.rmdirSync(folderPath);
        }
      }
    }
    
    db.db.prepare("DELETE FROM files WHERE status = 'revisado'").run();
    res.json({ success: true, message: 'All reviewed files deleted successfully' });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/files/bulk-delete - Delete multiple files by IDs
 */
router.post('/bulk-delete', (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid or empty IDs array' });
    }

    const cleanIds = ids.map(parseId).filter(Boolean);
    if (cleanIds.length !== ids.length || ids.length > 1000) {
      return res.status(400).json({ success: false, message: 'Invalid IDs' });
    }
    const placeholders = cleanIds.map(() => '?').join(',');
    const filesToDelete = db.db.prepare(`SELECT * FROM files WHERE id IN (${placeholders})`).all(...cleanIds);

    for (const file of filesToDelete) {
      if (fs.existsSync(file.filepath)) {
        fs.unlinkSync(file.filepath);
      }
      const folderPath = path.dirname(file.filepath);
      if (folderPath !== config.STORAGE_DIR && fs.existsSync(folderPath)) {
        const filesInFolder = fs.readdirSync(folderPath);
        if (filesInFolder.length === 0) {
          fs.rmdirSync(folderPath);
        }
      }
    }

    db.db.prepare(`DELETE FROM files WHERE id IN (${placeholders})`).run(...cleanIds);
    res.json({ success: true, message: `${filesToDelete.length} files deleted successfully` });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/files/:id - Details of a single file
 */
router.get('/:id', (req, res, next) => {
  try {
    const file = db.getFileById(req.params.id);
    if (!file) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }
    res.json({ success: true, file });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/files/:id/download - Stream/Download PDF
 */
router.get('/:id/download', (req, res, next) => {
  try {
    const file = db.getFileById(req.params.id);
    if (!file) {
      return res.status(404).json({ success: false, message: 'File record not found in database' });
    }

    if (!fs.existsSync(file.filepath)) {
      return res.status(404).json({ success: false, message: 'File physical path does not exist' });
    }

    const downloadDirectly = req.query.download === 'true';
    const filename = path.basename(file.filepath);

    // Set headers
    res.setHeader('Content-Type', 'application/pdf');
    if (downloadDirectly) {
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
    } else {
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(filename)}"`);
    }

    const stream = fs.createReadStream(file.filepath);
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/files/upload - Upload new files
 */
router.post('/upload', upload.array('files'), (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files uploaded' });
    }

    const uploadedRecords = [];

    for (const file of req.files) {
      const filename = sanitizeFilename(file.originalname);
      const meta = extractMetadata(filename);

      // Store as STORAGE_DIR/<folder>/<filename>, never outside STORAGE_DIR
      const targetDir = resolveInside(config.STORAGE_DIR, meta.folder);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const finalPath = resolveInside(targetDir, filename);

      // If the target location is different, rename/move the file
      if (file.path !== finalPath) {
        // If file already exists at target, delete it to avoid conflict
        if (fs.existsSync(finalPath)) {
          fs.unlinkSync(finalPath);
        }
        fs.renameSync(file.path, finalPath);
      }

      const fileData = {
        filename,
        filepath: finalPath,
        folder: meta.folder,
        patient_name: meta.patient_name,
        patient_id: meta.patient_id,
        file_size: file.size,
        mime_type: 'application/pdf',
        uploaded_by: req.user ? `web:${req.user.username}` : 'web'
      };

      db.saveFile(fileData);
      
      // Fetch inserted record (to include the new auto-increment ID)
      // Since filename is unique, we can grab it by filename
      const record = db.db.prepare('SELECT * FROM files WHERE filename = ?').get(filename);
      uploadedRecords.push(record);
    }

    res.json({
      success: true,
      message: `Successfully uploaded ${uploadedRecords.length} file(s)`,
      files: uploadedRecords
    });
  } catch (err) {
    // If upload fails, clean up temp files that were saved by multer but not moved
    if (req.files) {
      for (const file of req.files) {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      }
    }
    next(err);
  }
});

/**
 * PUT /api/files/:id/status - Update file status (pending/completed)
 */
router.put('/:id/status', (req, res, next) => {
  try {
    const file = db.getFileById(req.params.id);
    if (!file) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    const { status } = req.body;
    if (!status || !['no_revisado', 'revisado'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be "no_revisado" or "revisado"' });
    }

    db.updateFileStatus(req.params.id, status);
    const updatedFile = db.getFileById(req.params.id);
    res.json({ success: true, file: updatedFile });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/files/:id/rename - Rename a file
 */
router.put('/:id/rename', (req, res, next) => {
  try {
    const file = db.getFileById(req.params.id);
    if (!file) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    const { filename } = req.body;
    if (!filename || filename.trim() === '') {
      return res.status(400).json({ success: false, message: 'Filename is required' });
    }

    const newFilename = sanitizeFilename(filename);
    if (!newFilename || newFilename !== filename.trim()) {
      return res.status(400).json({ success: false, message: 'Nombre de archivo no válido' });
    }
    const updatedFile = db.renameFile(req.params.id, newFilename);
    res.json({ success: true, file: updatedFile });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

/**
 * DELETE /api/files/:id - Remove file from storage and database
 */
router.delete('/:id', (req, res, next) => {
  try {
    const file = db.getFileById(req.params.id);
    if (!file) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    // Try deleting physical file
    if (fs.existsSync(file.filepath)) {
      fs.unlinkSync(file.filepath);
      console.log(`[Files] Deleted physical file: ${file.filepath}`);
    } else {
      console.warn(`[Files] Physical file not found at ${file.filepath} during delete.`);
    }

    // Delete folder directory if empty (excluding STORAGE_DIR itself)
    const folderPath = path.dirname(file.filepath);
    if (folderPath !== config.STORAGE_DIR && fs.existsSync(folderPath)) {
      const filesInFolder = fs.readdirSync(folderPath);
      if (filesInFolder.length === 0) {
        fs.rmdirSync(folderPath);
        console.log(`[Files] Deleted empty folder: ${folderPath}`);
      }
    }

    // Delete record from DB
    db.deleteFileById(req.params.id);

    res.json({ success: true, message: 'File deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
