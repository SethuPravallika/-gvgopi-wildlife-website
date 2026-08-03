// middleware/upload.js
// ---------------------------------------------------------------
// Handles large file uploads (photos, videos, PDFs) straight from
// Dr. Gopi's computer/drive to disk, using disk-streaming (not
// memory buffering) so multi-hundred-MB videos don't crash the
// server. The size ceiling is controlled by MAX_UPLOAD_MB in .env.
// ---------------------------------------------------------------
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const uploadsRoot = path.join(__dirname, '..', 'uploads');

const folderFor = (fieldOrMime) => {
  if (fieldOrMime.startsWith('image/') ) return 'photos';
  if (fieldOrMime.startsWith('video/')) return 'videos';
  if (fieldOrMime === 'application/pdf') return 'documents';
  return 'documents';
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const sub = req.uploadFolderOverride || folderFor(file.mimetype);
    const dest = path.join(uploadsRoot, sub);
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  }
});

const allowedMimes = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska',
  'application/pdf'
];

const fileFilter = (req, file, cb) => {
  if (!allowedMimes.includes(file.mimetype)) {
    return cb(new Error(`Unsupported file type: ${file.mimetype}. Allowed: images, video, PDF.`));
  }
  cb(null, true);
};

const maxUploadMb = parseInt(process.env.MAX_UPLOAD_MB || '1024', 10);

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxUploadMb * 1024 * 1024, // large media (e.g. lecture videos) allowed
    files: 20
  }
});

// Helper to turn an absolute uploads path into a public URL path.
function toPublicPath(absPath) {
  const rel = path.relative(uploadsRoot, absPath).split(path.sep).join('/');
  return `/uploads/${rel}`;
}

module.exports = { upload, toPublicPath, uploadsRoot };
