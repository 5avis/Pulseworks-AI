import multer from 'multer';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

// Keep uploaded files in memory buffer instead of writing to disk
const storage = multer.memoryStorage();

// Accept only JPEG, PNG, WebP, and GIF images based on mimetype
function imageFileFilter(_req, file, cb) {
  if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
    const error = new Error('Only JPEG, PNG, WebP, and GIF images are allowed.');
    error.statusCode = 400;
    return cb(error, false);
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: imageFileFilter,
});

// Middleware expecting a single file under form field "file"
export const uploadSingleAttachment = upload.single('file');
