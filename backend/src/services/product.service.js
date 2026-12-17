import { discountPercent } from '@survei/shared/format.js';
import { PRODUCT_CRITERIA_VALUES } from '@survei/shared/constants.js';

import { getPool } from '../db/pool.js';
import { apiError } from '../lib/api-error.js';
import { deleteUploadFile, processAndStoreImage, uploadFileExists } from '../lib/storage/image.js';
import * as products from '../repositories/product.repo.js';
import { createAuditLog } from './audit.service.js';

/** Bentuk respons produk admin (sama dengan aplikasi lama: + discountPercent). */
export function toProductResponse(p) {
  return {
    ...p,
    rating: Number(p.rating),
    discountPercent: discountPercent(p.hargaNormal, p.hargaDiskon),
  };
}

function parseBool(v) {
  if (v === 'true' || v === '1' || v === 'ya') return true;
  if (v === 'false' || v === '0' || v === 'tidak') return false;
  return undefined;
}

/** Query string → filter. Nilai tak dikenal diabaikan (perilaku lama, tanpa 400). */
export function parseProductQuery(query) {
  const str = (key) => (typeof query[key] === 'string' ? query[key].trim() : '');
  const kriteria = str('kriteria').toUpperCase();
  return {
    filters: {
      q: str('q'),
      kategori: str('kategori'),
      grup: str('grup'),
      kriteria: PRODUCT_CRITERIA_VALUES.includes(kriteria) ? kriteria : '',
      isActive: typeof query.isActive === 'string' ? parseBool(query.isActive) : undefined,
      includeDeleted: query.includeDeleted === 'true',
    },
    page: Math.max(1, Math.trunc(Number(str('page') || '1')) || 1),
    pageSize: Math.min(100, Math.max(1, Math.trunc(Number(str('pageSize') || '20')) || 20)),
  };
}

export async function listProducts(query) {
  const db = getPool();
  const { filters, page, pageSize } = parseProductQuery(query);
  const [{ total, products: rows }, summary, filterOptions] = await Promise.all([
    products.listProducts(db, filters, { limit: pageSize, offset: (page - 1) * pageSize }),
    products.compositionSummary(db),
    products.filterOptions(db),
  ]);
  return {
    products: rows.map(toProductResponse),
    pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
    summary,
    filterOptions,
  };
}

async function getLiveProduct(db, id) {
  const product = await products.findById(db, id);
  if (!product || product.deletedAt) throw apiError('NOT_FOUND', 'Produk tidak ditemukan.');
  return product;
}

export async function getProduct(id) {
  return { product: toProductResponse(await getLiveProduct(getPool(), id)) };
}

export async function createProduct(admin, data) {
  const db = getPool();
  if (await products.findByKode(db, data.kode)) {
    throw apiError('CONFLICT', `Kode produk "${data.kode}" sudah digunakan.`);
  }
  const created = await products.insertProduct(db, data);
  await createAuditLog(admin.email, 'ADMIN_CREATE_PRODUCT', {
    productId: created.id,
    kode: created.kode,
  });
  return { product: toProductResponse(created) };
}

export async function updateProduct(admin, id, data) {
  const db = getPool();
  const existing = await getLiveProduct(db, id);
  await assertPhotoStillThere(data.fotoUrl, existing.fotoUrl);
  const updated = await products.updateProduct(db, id, data);
  await createAuditLog(admin.email, 'ADMIN_UPDATE_PRODUCT', {
    productId: updated.id,
    kode: updated.kode,
  });
  return { product: toProductResponse(updated) };
}

/** Form yang dibuka sebelum foto diganti masih membawa path lama, yang filenya sudah dihapus. */
async function assertPhotoStillThere(fotoUrl, currentUrl) {
  if (!fotoUrl?.startsWith('/uploads/') || fotoUrl === currentUrl) return;
  if (!(await uploadFileExists(fotoUrl))) {
    throw apiError(
      'CONFLICT',
      'Foto produk ini sudah diganti sejak form dibuka. Muat ulang halaman, lalu simpan lagi.',
    );
  }
}

/** Selalu soft delete: produk yang pernah tampil/dibeli tetap ada untuk data historis. */
export async function deleteProduct(admin, id) {
  const db = getPool();
  const existing = await getLiveProduct(db, id);
  await products.softDelete(db, id);
  await createAuditLog(admin.email, 'ADMIN_DELETE_PRODUCT', {
    productId: existing.id,
    kode: existing.kode,
    softDelete: true,
  });
  return { ok: true };
}

export async function assertProductExists(id) {
  await getLiveProduct(getPool(), id);
}

/** Hapus file foto lama hanya bila tidak ada produk atau snapshot responden yang memakainya. */
export async function deletePhotoIfUnused(db, fotoUrl) {
  if (!fotoUrl?.startsWith('/uploads/')) return;
  if (!(await products.isPhotoReferenced(db, fotoUrl))) await deleteUploadFile(fotoUrl);
}

/** Upload foto satu produk; file lama di /uploads dibersihkan setelah DB diperbarui. */
export async function uploadPhoto(admin, id, buffer) {
  const db = getPool();
  const product = await getLiveProduct(db, id);
  const result = await processAndStoreImage(buffer);
  if (!result.ok) {
    const error = apiError('VALIDATION_ERROR', result.error.message);
    if (result.error.code === 'TOO_LARGE') error.status = 413;
    throw error;
  }
  await products.setFotoUrl(db, id, result.publicUrl);
  await deletePhotoIfUnused(db, product.fotoUrl);
  await createAuditLog(admin.email, 'ADMIN_UPLOAD_PRODUCT_PHOTO', {
    productId: id,
    kode: product.kode,
    fotoUrl: result.publicUrl,
  });
  return { ok: true, fotoUrl: result.publicUrl };
}
