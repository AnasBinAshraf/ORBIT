import multer from 'multer';
import ApiError from '../utils/ApiError.js';

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

const parseSingleFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 5 },
}).single('file');

export function receiveFile(req, res, next) {
  parseSingleFile(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return next(new ApiError(413, 'File is too large (max 10 MB)'));
      }
      return next(new ApiError(400, 'Invalid upload'));
    }

    next(error);
  });
}