import { ApiError, errorBody } from '../lib/api-error.js';

/** Error handler terakhir: ApiError -> format standar; selain itu 500 tanpa detail sensitif. */
export function errorHandler(err, req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json(errorBody(err.code, err.message, err.details));
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json(errorBody('VALIDATION_ERROR', 'Permintaan terlalu besar.'));
  }
  // Galat klien dari middleware Express (mis. `express.static` dengan fallthrough:false untuk
  // file yang tidak ada) membawa status 4xx; jangan diubah menjadi 500. `expose` sengaja tidak
  // dicek (send menandai 404 ENOENT expose:false karena pesannya memuat path); pesan aslinya
  // memang tidak pernah dikirim ke klien.
  if (Number.isInteger(err?.status) && err.status >= 400 && err.status < 500) {
    if (err.status === 404) return res.status(404).json(errorBody('NOT_FOUND', 'Tidak ditemukan.'));
    return res.status(err.status).json(errorBody('VALIDATION_ERROR', 'Permintaan tidak valid.'));
  }
  req.log?.error(
    { err: { message: err?.message, code: err?.code, stack: err?.stack } },
    'unhandled',
  );
  if (res.headersSent) return res.end();
  return res
    .status(500)
    .json(errorBody('INTERNAL_ERROR', 'Terjadi kesalahan pada server. Silakan coba lagi.'));
}

export function apiNotFound(req, res) {
  res.status(404).json(errorBody('NOT_FOUND', 'Endpoint tidak ditemukan.'));
}
