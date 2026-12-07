import { sendError } from '../lib/api-error.js';

/** 400 INVALID_BODY bila body JSON rusak (perilaku route responden aplikasi lama). */
export function rejectInvalidJson(req, res, next) {
  if (req.bodyError === 'invalid_json') {
    return sendError(res, 400, 'INVALID_BODY', 'Format JSON permintaan tidak valid.');
  }
  if (req.bodyError === 'too_large') {
    return sendError(res, 400, 'INVALID_BODY', 'Permintaan terlalu besar.');
  }
  return next();
}
