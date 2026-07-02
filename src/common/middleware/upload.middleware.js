import multer from 'multer';
import { ValidationError } from '../utils/errors.js';

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/pdf',
];

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new ValidationError(`Format file tidak didukung: ${file.mimetype}. Gunakan JPG, PNG, atau PDF.`), false);
  }
};

/**
 * Single file upload middleware
 * Usage: uploadSingle('file')
 */
export const uploadSingle = (fieldName = 'file') => {
  return multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE },
  }).single(fieldName);
};

/**
 * Multiple file upload middleware
 * Usage: uploadMultiple('files', 5)
 */
export const uploadMultiple = (fieldName = 'files', maxCount = 5) => {
  return multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE },
  }).array(fieldName, maxCount);
};

/**
 * Handle multer errors
 */
export const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        status: 'error',
        message: 'Ukuran file melebihi batas maksimal 5MB',
      });
    }
    return res.status(400).json({ status: 'error', message: err.message });
  }
  if (err instanceof ValidationError) {
    return res.status(400).json({ status: 'error', message: err.message });
  }
  next(err);
};
