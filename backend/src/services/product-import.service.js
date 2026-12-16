import {
  PRODUCT_IMPORT_OBSOLETE_HEADERS,
  PRODUCT_IMPORT_REQUIRED_HEADERS,
  validateProductImportRow,
} from '@survei/shared/validators/product-import.js';

import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import { consumeImportToken, createImportToken } from '../lib/excel/import-token.js';
import * as products from '../repositories/product.repo.js';
import { createAuditLog } from './audit.service.js';
import {
  assertCommittable,
  parseWithHeaders,
  requireImportToken,
  transactionFailed,
} from './import-common.js';

export const PRODUCT_IMPORT_MAX_ROWS = 2000;

const FOTO_URL_ROW_WARNING =
  'foto_url eksternal hanya dipakai bila produk belum punya foto upload. Link tidak dijamin permanen; link Google Drive/halaman biasa bukan gambar langsung (gunakan URL gambar langsung).';
const FOTO_URL_WARNING =
  'Sebagian baris berisi foto_url eksternal. foto_url hanya dipakai bila produk belum punya foto upload. Link eksternal tidak dijamin permanen; link Google Drive/halaman biasa bukan gambar langsung (gunakan URL gambar langsung https://...). ';

const hasUploadedPhoto = (p) => Boolean(p?.fotoUrl?.startsWith('/uploads/'));

/** Validasi per baris + duplikat kode di dalam file. */
function validateRows(rows) {
  const validRows = [];
  const rowErrors = [];
  const seen = new Set();
  for (const row of rows) {
    const rowNumber = Number(row.__rowNumber ?? '0');
    const res = validateProductImportRow(row);
    if (!res.ok) {
      rowErrors.push({ rowNumber, kode: row.kode_produk, messages: res.messages });
      continue;
    }
    if (seen.has(res.data.kode)) {
      rowErrors.push({
        rowNumber,
        kode: res.data.kode,
        messages: [`Duplikat kode_produk "${res.data.kode}" di dalam file.`],
      });
      continue;
    }
    seen.add(res.data.kode);
    validRows.push({ rowNumber, ...res.data });
  }
  return { validRows, rowErrors };
}

/** Kolom lama (mis. `tag_gender` sebelum PRD v1.7) tidak menggagalkan impor, cukup diberi tahu. */
function obsoleteHeaderWarnings(headers) {
  const present = PRODUCT_IMPORT_OBSOLETE_HEADERS.filter((h) => headers.includes(h));
  return present.length === 0
    ? []
    : [`Kolom ${present.join(', ')} sudah tidak dipakai dan diabaikan.`];
}

export async function previewProductImport(admin, file) {
  const parsed = await parseWithHeaders(file, {
    maxRows: PRODUCT_IMPORT_MAX_ROWS,
    requiredHeaders: PRODUCT_IMPORT_REQUIRED_HEADERS,
    headerMessage: (missing) => `Kolom wajib tidak ditemukan pada file: ${missing}.`,
  });
  const { validRows, rowErrors } = validateRows(parsed.rows);

  const existing = await products.findByKodes(
    getPool(),
    validRows.map((v) => v.kode),
  );
  const byKode = new Map(existing.map((p) => [p.kode, p]));

  const keepsDiscount = !parsed.headers.includes('harga_diskon');
  const committable = validRows.filter((v) => {
    const stored = byKode.get(v.kode)?.hargaDiskon ?? null;
    if (!keepsDiscount || stored === null || v.hargaNormal > stored) return true;
    rowErrors.push({
      rowNumber: v.rowNumber,
      kode: v.kode,
      messages: [
        `harga_normal tidak lebih besar dari harga_diskon yang tersimpan (${stored}). Tambahkan kolom harga_diskon untuk mengubah atau mengosongkannya.`,
      ],
    });
    return false;
  });
  rowErrors.sort((a, b) => a.rowNumber - b.rowNumber);

  const items = committable.map((v) => {
    const current = byKode.get(v.kode);
    return {
      ...v,
      isUpdate: Boolean(current),
      hasPhotoUpload: hasUploadedPhoto(current),
      warningFotoUrl: v.fotoUrl && !hasUploadedPhoto(current) ? FOTO_URL_ROW_WARNING : null,
    };
  });
  const updateCount = items.filter((i) => i.isUpdate).length;

  const token = createImportToken('products', admin.userId, {
    validRows: items,
    headers: parsed.headers,
    totalRows: parsed.rows.length,
    errorCount: rowErrors.length,
  });
  const fotoUrlWarnings = items
    .filter((i) => i.warningFotoUrl)
    .map((i) => ({ rowNumber: i.rowNumber, kode: i.kode, message: i.warningFotoUrl }));

  return {
    importToken: token.token,
    summary: {
      totalRows: parsed.rows.length,
      validCount: items.length,
      errorCount: rowErrors.length,
      newCount: items.length - updateCount,
      updateCount,
    },
    rowErrors,
    warnings: [
      ...(fotoUrlWarnings.length > 0 ? [FOTO_URL_WARNING] : []),
      ...obsoleteHeaderWarnings(parsed.headers),
    ],
    fotoUrlWarnings,
    sampleValid: items.slice(0, 10),
  };
}

/** Upsert semua baris valid dalam satu transaksi atomik. */
export async function commitProductImport(admin, { importToken, mode }) {
  const entry = requireImportToken(
    importToken,
    'products',
    admin.userId,
    'Token pratinjau impor tidak valid atau sudah kedaluwarsa.',
  );
  const { validRows, headers, totalRows, errorCount } = entry.data;
  assertCommittable(validRows, errorCount, mode);

  let counts;
  try {
    counts = await withTransaction(async (client) => {
      let importedCount = 0;
      let updatedCount = 0;
      for (const row of validRows) {
        const { inserted } = await products.upsertImported(client, row, headers);
        if (inserted) importedCount += 1;
        else updatedCount += 1;
      }
      return { importedCount, updatedCount };
    });
  } catch (error) {
    throw transactionFailed(error, 'products', 'Gagal menyimpan data impor ke database.');
  }

  consumeImportToken(importToken);
  await createAuditLog(admin.email, 'ADMIN_IMPORT_PRODUCTS', { totalRows, ...counts, mode });
  return { ok: true, ...counts };
}
