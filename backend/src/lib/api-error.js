import { ERROR_CODES } from '@survei/shared/error-codes.js';

/** Error yang aman dikirim ke klien dengan format `{ error: { code, message, details } }`. */
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Buat ApiError dari kode standar (Lampiran B); pesan bawaan bisa diganti. */
export function apiError(code, message, details) {
  const known = ERROR_CODES[code] ?? ERROR_CODES.INTERNAL_ERROR;
  return new ApiError(known.status, code, message ?? known.message, details);
}

export function errorBody(code, message, details) {
  return { error: { code, message, ...(details !== undefined ? { details } : {}) } };
}

export function sendError(res, status, code, message, details) {
  return res.status(status).json(errorBody(code, message, details));
}
