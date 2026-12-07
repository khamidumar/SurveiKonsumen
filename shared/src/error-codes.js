/**
 * Kode error standar (PRD Lampiran B) beserta status HTTP dan pesan bawaan.
 * Endpoint boleh memakai pesan yang lebih spesifik; kodenya tetap dari daftar ini.
 */
export const ERROR_CODES = {
  VALIDATION_ERROR: { status: 400, message: 'Input tidak valid.' },
  INVALID_BODY: { status: 400, message: 'Format JSON permintaan tidak valid.' },
  UNAUTHORIZED: { status: 401, message: 'Sesi tidak ditemukan atau sudah kedaluwarsa.' },
  ACCOUNT_LOCKED: { status: 423, message: 'Akun admin terkunci sementara.' },
  FORBIDDEN_STAGE: { status: 403, message: 'Tahap ini tidak tersedia untuk status Anda saat ini.' },
  SURVEY_CLOSED: {
    status: 403,
    message: 'Survei sedang ditutup. Pendaftaran baru tidak tersedia.',
  },
  CSRF_BLOCKED: { status: 403, message: 'Verifikasi Origin gagal.' },
  NOT_FOUND: { status: 404, message: 'Sumber daya tidak ditemukan.' },
  INVALID_CODE: { status: 404, message: 'Kode lanjut tidak valid.' },
  CONFLICT: { status: 409, message: 'Data bentrok dengan data yang sudah ada.' },
  INCOMPLETE_SURVEY: { status: 422, message: 'Masih ada soal yang belum diisi.' },
  INSUFFICIENT_BALANCE: { status: 422, message: 'Maaf, sisa uang dummy Anda tidak mencukupi.' },
  QTY_EXCEEDS_LIMIT: { status: 422, message: 'Jumlah melebihi batas per produk.' },
  PRODUCT_NOT_IN_CATALOG: { status: 422, message: 'Produk ini tidak ada di katalog Anda.' },
  EMPTY_CART: { status: 422, message: 'Keranjang masih kosong.' },
  RATE_LIMITED: { status: 429, message: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' },
  PARSE_ERROR: { status: 400, message: 'File tidak bisa dibaca.' },
  INVALID_HEADERS: { status: 400, message: 'Kolom wajib tidak ditemukan.' },
  INVALID_TOKEN: {
    status: 400,
    message: 'Token pratinjau impor tidak valid atau sudah kedaluwarsa.',
  },
  NO_VALID_ROWS: { status: 400, message: 'Tidak ada baris valid untuk disimpan.' },
  HAS_ERRORS: {
    status: 400,
    message: 'Masih ada baris error. Gunakan mode simpan baris valid saja atau perbaiki file.',
  },
  TOO_MANY_FILES: { status: 400, message: 'Maksimal 100 file per unggahan.' },
  INVALID_FILE: { status: 400, message: 'Nama file tidak valid.' },
  NO_MATCHED_FILES: { status: 400, message: 'Tidak ada foto yang cocok untuk disimpan.' },
  PREVIEW_FAILED: { status: 500, message: 'Gagal memproses pratinjau foto.' },
  FILE_COPY_FAILED: { status: 500, message: 'Gagal menyalin file foto.' },
  INTERNAL_ERROR: { status: 500, message: 'Terjadi kesalahan pada server.' },
  TRANSACTION_FAILED: { status: 500, message: 'Gagal menyimpan data impor ke database.' },
};
