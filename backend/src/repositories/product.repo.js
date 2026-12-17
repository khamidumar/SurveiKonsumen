import { camelRow, likePattern } from '../db/rows.js';
import { isUuid } from './question.repo.js';

export const PRODUCT_COLUMNS = `id, kode, grup, nama, kategori, harga_normal, harga_diskon,
  rating, jumlah_terjual, ongkir, kriteria, foto_url, deskripsi, is_active, deleted_at, created_at, updated_at`;

export function mapProduct(row) {
  return camelRow(row);
}

/** Seed: buat produk bila kode belum ada; data yang diubah admin tidak ditimpa. */
export async function insertSeedProduct(db, p) {
  await db.query(
    `INSERT INTO products (kode, grup, nama, kategori, harga_normal, harga_diskon,
       rating, jumlah_terjual, kriteria, foto_url, deskripsi, ongkir)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     ON CONFLICT (kode) DO NOTHING`,
    [
      p.kode,
      p.grup,
      p.nama,
      p.kategori,
      p.hargaNormal,
      p.hargaDiskon,
      p.rating,
      p.jumlahTerjual,
      p.kriteria,
      p.fotoUrl ?? null,
      p.deskripsi,
      p.ongkir ?? 0,
    ],
  );
}

export async function countAll(db) {
  const { rows } = await db.query('SELECT count(*)::int AS n FROM products');
  return rows[0].n;
}

/** WHERE + nilai untuk filter daftar produk admin (semua nilai berparameter). */
function productFilters(f) {
  const where = [];
  const values = [];
  const add = (sql, value) => {
    values.push(value);
    where.push(sql.replaceAll('?', `$${values.length}`));
  };
  if (!f.includeDeleted) where.push('deleted_at IS NULL');
  if (f.q) {
    add('(kode ILIKE ? OR nama ILIKE ? OR kategori ILIKE ? OR grup ILIKE ?)', likePattern(f.q));
  }
  if (f.kategori) add('lower(kategori) = lower(?)', f.kategori);
  if (f.grup) add('lower(grup) = lower(?)', f.grup);
  if (f.kriteria) add('kriteria = ?', f.kriteria);
  if (f.isActive !== undefined) add('is_active = ?', f.isActive);
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', values };
}

/** Daftar produk admin, terbaru diubah lebih dulu (urutan tetap, bukan input klien). */
export async function listProducts(db, filters, { limit, offset }) {
  const { sql, values } = productFilters(filters);
  const [{ rows: countRows }, { rows }] = await Promise.all([
    db.query(`SELECT count(*)::int AS n FROM products ${sql}`, values),
    db.query(
      `SELECT ${PRODUCT_COLUMNS} FROM products ${sql}
        ORDER BY updated_at DESC, id ASC
        LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset],
    ),
  ]);
  return { total: countRows[0].n, products: rows.map(mapProduct) };
}

/** Komposisi produk yang belum dihapus per kriteria (+ jumlah yang tampil di katalog). */
export async function compositionSummary(db) {
  const { rows } = await db.query(
    `SELECT kriteria AS key, count(*)::int AS n,
            count(*) FILTER (WHERE is_active)::int AS active
       FROM products WHERE deleted_at IS NULL GROUP BY kriteria`,
  );
  return {
    byKriteria: Object.fromEntries(rows.map((r) => [r.key, r.n])),
    total: rows.reduce((sum, r) => sum + r.n, 0),
    totalActive: rows.reduce((sum, r) => sum + r.active, 0),
  };
}

/** Nilai kategori dan grup yang ada (produk belum dihapus), untuk pilihan filter admin. */
export async function filterOptions(db) {
  const { rows } = await db.query(
    `SELECT 'kategori' AS field, kategori AS value FROM products WHERE deleted_at IS NULL
     UNION
     SELECT 'grup', grup FROM products WHERE deleted_at IS NULL
     ORDER BY field, value`,
  );
  const pick = (field) => rows.filter((r) => r.field === field && r.value).map((r) => r.value);
  return { kategori: pick('kategori'), grup: pick('grup') };
}

export async function findById(db, id) {
  if (!isUuid(id)) return null;
  const { rows } = await db.query(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = $1`, [id]);
  return mapProduct(rows[0]);
}

export async function findByKode(db, kode) {
  const { rows } = await db.query(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE kode = $1`, [
    kode,
  ]);
  return mapProduct(rows[0]);
}

/** Pasangan kolom DB ↔ field domain yang boleh ditulis admin (selain `kode`). */
export const PRODUCT_WRITE_FIELDS = [
  ['grup', 'grup'],
  ['nama', 'nama'],
  ['kategori', 'kategori'],
  ['harga_normal', 'hargaNormal'],
  ['harga_diskon', 'hargaDiskon'],
  ['rating', 'rating'],
  ['jumlah_terjual', 'jumlahTerjual'],
  ['ongkir', 'ongkir'],
  ['kriteria', 'kriteria'],
  ['foto_url', 'fotoUrl'],
  ['deskripsi', 'deskripsi'],
  ['is_active', 'isActive'],
];

export async function insertProduct(db, p) {
  const cols = ['kode', ...PRODUCT_WRITE_FIELDS.map(([c]) => c)];
  const values = [p.kode, ...PRODUCT_WRITE_FIELDS.map(([, k]) => p[k] ?? null)];
  const { rows } = await db.query(
    `INSERT INTO products (${cols.join(', ')})
     VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')})
     RETURNING ${PRODUCT_COLUMNS}`,
    values,
  );
  return mapProduct(rows[0]);
}

export async function updateProduct(db, id, p) {
  const sets = PRODUCT_WRITE_FIELDS.map(([c], i) => `${c} = $${i + 2}`).join(', ');
  const { rows } = await db.query(
    `UPDATE products SET ${sets}, updated_at = now() WHERE id = $1 RETURNING ${PRODUCT_COLUMNS}`,
    [id, ...PRODUCT_WRITE_FIELDS.map(([, k]) => p[k] ?? null)],
  );
  return mapProduct(rows[0]);
}

export async function softDelete(db, id) {
  await db.query(
    'UPDATE products SET deleted_at = now(), is_active = false, updated_at = now() WHERE id = $1',
    [id],
  );
}

export async function setFotoUrl(db, id, fotoUrl) {
  await db.query('UPDATE products SET foto_url = $2, updated_at = now() WHERE id = $1', [
    id,
    fotoUrl,
  ]);
}

/** Produk (termasuk yang dihapus) dengan kode di daftar, untuk pratinjau impor. */
export async function findByKodes(db, kodes) {
  if (kodes.length === 0) return [];
  const { rows } = await db.query(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE kode = ANY($1::text[])`,
    [kodes],
  );
  return rows.map(mapProduct);
}

/** Kolom opsional impor: kolom DB → header file yang mengisinya. */
const OPTIONAL_IMPORT_COLUMNS = {
  harga_diskon: 'harga_diskon',
  ongkir: 'ongkir',
  deskripsi: 'deskripsi',
  is_active: 'aktif',
};

function importedAssignment(column, headers) {
  const header = OPTIONAL_IMPORT_COLUMNS[column];
  if (!header || headers.includes(header)) return `${column} = EXCLUDED.${column}`;
  if (column === 'is_active') {
    return 'is_active = CASE WHEN products.deleted_at IS NOT NULL THEN true ELSE products.is_active END';
  }
  return `${column} = products.${column}`;
}

/**
 * Upsert satu baris impor berdasarkan `kode`. Produk terhapus diaktifkan kembali.
 * Kolom opsional yang tidak ada di header file tidak menimpa nilai lama.
 * `foto_url` impor hanya dipakai bila produk belum punya foto upload.
 * Hasil `{ inserted }` (true bila baris baru).
 */
export async function upsertImported(db, p, headers) {
  const cols = ['kode', ...PRODUCT_WRITE_FIELDS.map(([c]) => c)];
  const values = [p.kode, ...PRODUCT_WRITE_FIELDS.map(([, k]) => p[k] ?? null)];
  const updates = PRODUCT_WRITE_FIELDS.filter(([c]) => c !== 'foto_url')
    .map(([c]) => importedAssignment(c, headers))
    .join(', ');
  const { rows } = await db.query(
    `INSERT INTO products (${cols.join(', ')})
     VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')})
     ON CONFLICT (kode) DO UPDATE SET ${updates},
       foto_url = CASE
         WHEN EXCLUDED.foto_url IS NOT NULL
          AND (products.foto_url IS NULL OR products.foto_url NOT LIKE '/uploads/%')
         THEN EXCLUDED.foto_url ELSE products.foto_url END,
       deleted_at = NULL, updated_at = now()
     RETURNING (xmax = 0) AS inserted`,
    values,
  );
  return { inserted: rows[0].inserted };
}

/** Produk belum dihapus (ringkas) untuk mencocokkan nama file foto dengan kode. */
export async function listLiveCodes(db) {
  const { rows } = await db.query(
    'SELECT id, kode, nama, foto_url FROM products WHERE deleted_at IS NULL',
  );
  return rows.map(mapProduct);
}

/** Kunci baris produk untuk impor foto massal. */
export async function lockFotoByIds(db, ids) {
  const valid = ids.filter(isUuid);
  if (valid.length === 0) return [];
  const { rows } = await db.query(
    `SELECT id, kode, foto_url FROM products WHERE id = ANY($1::uuid[])
      ORDER BY id FOR UPDATE`,
    [valid],
  );
  return rows.map(mapProduct);
}

/** File foto masih dipakai produk mana pun atau snapshot katalog responden. */
export async function isPhotoReferenced(db, fotoUrl) {
  const { rows } = await db.query(
    `SELECT EXISTS (SELECT 1 FROM products WHERE foto_url = $1)
         OR EXISTS (SELECT 1 FROM product_displays WHERE snapshot->>'fotoUrl' = $1) AS used`,
    [fotoUrl],
  );
  return rows[0].used;
}
