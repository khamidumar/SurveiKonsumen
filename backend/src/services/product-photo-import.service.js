import { readFile } from 'node:fs/promises';

import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import { apiError } from '../lib/api-error.js';
import {
  consumeImportToken,
  createImportToken,
  getImportToken,
} from '../lib/excel/import-token.js';
import { deleteUploadFile } from '../lib/storage/image.js';
import {
  cleanupStaleTempDirs,
  cleanupTempDir,
  normalizeKodeFromFilename,
  promoteTempFile,
  saveTempNormalizedImage,
  tempFilePath,
} from '../lib/storage/photo-import.js';
import { getLogger } from '../middleware/logger.js';
import * as products from '../repositories/product.repo.js';
import { createAuditLog } from './audit.service.js';
import { requireImportToken, transactionFailed } from './import-common.js';
import { deletePhotoIfUnused } from './product.service.js';

const hasUploadedPhoto = (p) => Boolean(p?.fotoUrl?.startsWith('/uploads/'));

/** Satu file → item pratinjau (matched / no_product / invalid). */
async function previewItem(token, file, product) {
  const kode = normalizeKodeFromFilename(file.originalname);
  const base = {
    originalName: file.originalname,
    kode,
    matchedProductId: product?.id ?? null,
    matchedProductName: product?.nama ?? null,
    matchedKode: product?.kode ?? null,
    hasExistingPhoto: hasUploadedPhoto(product),
  };
  if (file.tooLarge) return { ...base, status: 'invalid', reason: 'Ukuran file melebihi 2 MB.' };

  const saved = await saveTempNormalizedImage(token, file.buffer);
  if (saved.error) return { ...base, status: 'invalid', reason: saved.error };
  if (!product) {
    return {
      ...base,
      status: 'no_product',
      reason: `Tidak ada produk dengan kode "${kode}".`,
      tempFileName: saved.tempFileName,
      ext: saved.ext,
    };
  }
  return { ...base, status: 'matched', tempFileName: saved.tempFileName, ext: saved.ext };
}

export async function previewPhotoImport(admin, files) {
  cleanupStaleTempDirs().catch(() => undefined);
  if (files.length === 0) {
    throw apiError('VALIDATION_ERROR', 'Pilih minimal 1 file foto (field: files).');
  }

  const tokenPayload = createImportToken('product-photos', admin.userId, { items: [] });
  const { token } = tokenPayload;
  const items = [];
  try {
    const live = await products.listLiveCodes(getPool());
    const byKode = new Map(live.map((p) => [p.kode.trim().toLowerCase(), p]));
    for (const file of files) {
      const product = byKode.get(normalizeKodeFromFilename(file.originalname)) ?? null;
      items.push(await previewItem(token, file, product));
    }
  } catch (error) {
    await cleanupTempDir(token);
    consumeImportToken(token);
    getLogger().error({ err: error?.message }, '[import] Pratinjau foto gagal');
    throw apiError('PREVIEW_FAILED', 'Gagal memproses pratinjau foto.');
  }
  tokenPayload.data.items.push(...items);

  const count = (fn) => items.filter(fn).length;
  return {
    importToken: token,
    summary: {
      total: items.length,
      matched: count((i) => i.status === 'matched'),
      noProduct: count((i) => i.status === 'no_product'),
      invalid: count((i) => i.status === 'invalid'),
      alreadyHasPhoto: count((i) => i.status === 'matched' && i.hasExistingPhoto),
    },
    items: items.map((i) => ({ ...i, hasPreview: Boolean(i.tempFileName) })),
  };
}

/** Salin semua file cocok ke folder upload lebih dulu (dibersihkan bila gagal). */
async function promoteAll(token, matched) {
  const promoted = [];
  try {
    for (const item of matched) {
      promoted.push({ item, url: await promoteTempFile(token, item.tempFileName, item.ext) });
    }
  } catch (error) {
    await Promise.all(promoted.map((p) => deleteUploadFile(p.url)));
    getLogger().error({ err: error?.message }, '[import] Salin foto gagal');
    throw apiError('FILE_COPY_FAILED', 'Gagal menyalin file foto.');
  }
  return promoted;
}

/**
 * Kunci baris produk lalu tentukan foto yang dipasang. File yang sama untuk satu produk
 * diproses berurutan sehingga foto sebelumnya ikut terhitung "sudah ada".
 */
async function applyPhotos(client, promoted, overwriteExisting) {
  const locked = await products.lockFotoByIds(
    client,
    promoted.map((p) => p.item.matchedProductId),
  );
  const currentFoto = new Map(locked.map((p) => [p.id, p.fotoUrl]));
  const applied = [];
  const skipped = [];
  for (const p of promoted) {
    const id = p.item.matchedProductId;
    if (!currentFoto.has(id)) {
      skipped.push(p);
      continue;
    }
    const old = currentFoto.get(id);
    const hasExisting = Boolean(old?.startsWith('/uploads/'));
    if (hasExisting && !overwriteExisting) {
      skipped.push({ ...p, existing: true });
      continue;
    }
    await products.setFotoUrl(client, id, p.url);
    currentFoto.set(id, p.url);
    applied.push({ ...p, oldFotoUrl: hasExisting ? old : null });
  }
  return { applied, skipped };
}

function closeToken(token) {
  consumeImportToken(token);
  return cleanupTempDir(token);
}

export async function commitPhotoImport(admin, { importToken, overwriteExisting }) {
  const entry = requireImportToken(
    importToken,
    'product-photos',
    admin.userId,
    'Token pratinjau tidak valid atau sudah kedaluwarsa.',
  );
  const items = entry.data.items ?? [];
  const matched = items.filter(
    (i) => i.status === 'matched' && i.matchedProductId && i.tempFileName && i.ext,
  );
  if (matched.length === 0) {
    await closeToken(importToken);
    throw apiError('NO_MATCHED_FILES', 'Tidak ada foto yang cocok untuk disimpan.');
  }

  const promoted = await promoteAll(importToken, matched);
  let result;
  try {
    result = await withTransaction((client) => applyPhotos(client, promoted, overwriteExisting));
  } catch (error) {
    await Promise.all(promoted.map((p) => deleteUploadFile(p.url)));
    throw transactionFailed(error, 'product-photos', 'Gagal menyimpan tautan foto ke database.');
  }

  const { applied, skipped } = result;
  await Promise.all([
    ...skipped.map((p) => deleteUploadFile(p.url)),
    ...applied.map((a) => deletePhotoIfUnused(getPool(), a.oldFotoUrl)),
  ]);
  await closeToken(importToken);

  const skippedExisting = skipped.filter((s) => s.existing).length;
  const overwrittenCount = applied.filter((a) => a.oldFotoUrl).length;
  if (applied.length === 0) {
    return {
      ok: true,
      savedCount: 0,
      skippedExisting,
      overwrittenCount: 0,
      message: 'Tidak ada foto yang disimpan (semua sudah punya foto dan opsi timpa mati).',
    };
  }
  await createAuditLog(admin.email, 'ADMIN_IMPORT_PRODUCT_PHOTOS', {
    total: items.length,
    matched: matched.length,
    savedCount: applied.length,
    skippedExisting,
    overwrittenCount,
    invalid: items.filter((i) => i.status === 'invalid').length,
    noProduct: items.filter((i) => i.status === 'no_product').length,
  });
  return { ok: true, savedCount: applied.length, skippedExisting, overwrittenCount };
}

const MIME_BY_EXT = { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg' };

/** Berkas pratinjau sementara milik token admin ini (`kind` = jenis impor gambar). */
export async function readPreviewFile(admin, token, name, kind = 'product-photos') {
  if (!getImportToken(token, kind, admin.userId)) {
    throw apiError('NOT_FOUND', 'Token pratinjau tidak valid.');
  }
  const filePath = tempFilePath(token, name);
  if (!filePath) throw apiError('INVALID_FILE', 'Nama file tidak valid.');
  try {
    const buffer = await readFile(filePath);
    return { buffer, mime: MIME_BY_EXT[name.split('.').pop()] };
  } catch {
    throw apiError('NOT_FOUND', 'File pratinjau tidak ditemukan.');
  }
}
