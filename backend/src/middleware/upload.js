import multer from 'multer';

import { sendError } from '../lib/api-error.js';

/**
 * Terima satu file multipart di memori (`req.file`). Batas ukuran ditegakkan saat stream
 * dibaca sehingga file besar tidak pernah ditampung utuh.
 * `tooLarge` = `{ status, code, message }` untuk file yang melebihi `maxBytes`.
 */
export function singleFile(field, { maxBytes, tooLarge, missingMessage }) {
  const parser = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: 1, fields: 10 },
    defParamCharset: 'utf8',
  }).single(field);

  return (req, res, next) => {
    parser(req, res, (error) => {
      if (error?.code === 'LIMIT_FILE_SIZE') {
        return sendError(res, tooLarge.status, tooLarge.code, tooLarge.message);
      }
      if (error) return sendError(res, 400, 'VALIDATION_ERROR', missingMessage);
      if (!req.file) return sendError(res, 400, 'VALIDATION_ERROR', missingMessage);
      return next();
    });
  };
}

/**
 * Storage memori yang menyimpan paling banyak `maxBytes` per file. File yang lebih besar
 * tidak ditampung: stream dibuang dan file ditandai `tooLarge` agar bisa dilaporkan
 * per file (perilaku aplikasi lama) tanpa menggagalkan unggahan lain.
 */
function cappedMemoryStorage(maxBytes) {
  return {
    _handleFile(req, file, cb) {
      const chunks = [];
      let size = 0;
      let tooLarge = false;
      file.stream.on('data', (chunk) => {
        size += chunk.length;
        if (size > maxBytes) {
          tooLarge = true;
          chunks.length = 0;
        } else if (!tooLarge) {
          chunks.push(chunk);
        }
      });
      file.stream.on('error', cb);
      file.stream.on('end', () => {
        cb(null, { size, tooLarge, buffer: tooLarge ? Buffer.alloc(0) : Buffer.concat(chunks) });
      });
    },
    _removeFile(req, file, cb) {
      delete file.buffer;
      cb(null);
    },
  };
}

/** Banyak file sekaligus (`req.files`, hanya dari `field`) untuk foto massal. */
export function manyFiles(field, { maxBytes, maxCount, tooManyMessage }) {
  const parser = multer({
    storage: cappedMemoryStorage(maxBytes),
    limits: { files: maxCount, fields: 10 },
    defParamCharset: 'utf8',
  }).any();

  return (req, res, next) => {
    parser(req, res, (error) => {
      if (error?.code === 'LIMIT_FILE_COUNT') {
        return sendError(res, 400, 'TOO_MANY_FILES', tooManyMessage);
      }
      if (error) return sendError(res, 400, 'VALIDATION_ERROR', 'Format unggahan tidak valid.');
      req.files = (req.files ?? []).filter((f) => f.fieldname === field);
      return next();
    });
  };
}
