import { camelRow } from '../db/rows.js';
import { isUuid } from './question.repo.js';

/** Produk aktif & belum dihapus sebagai input algoritma katalog (rating → number). */
export async function listCatalogCandidates(db) {
  const { rows } = await db.query(
    `SELECT id, kode, grup, nama, kategori, gender_tag, harga_normal, harga_diskon, rating,
            jumlah_terjual, kriteria, foto_url, deskripsi
       FROM products WHERE is_active = true AND deleted_at IS NULL`,
  );
  return rows.map((r) => ({ ...camelRow(r), rating: Number(r.rating) }));
}

/** Kunci baris responden untuk operasi belanja (keranjang, checkout, katalog). */
export async function lockRespondent(db, id) {
  const { rows } = await db.query(
    'SELECT id, status, saldo_awal, gender, seed FROM respondents WHERE id = $1 FOR UPDATE',
    [id],
  );
  return camelRow(rows[0]);
}

export async function markShoppingStarted(db, id) {
  await db.query(
    `UPDATE respondents SET shopping_start_at = COALESCE(shopping_start_at, now()),
            last_active_at = now()
      WHERE id = $1`,
    [id],
  );
}

export async function listDisplays(db, respondentId) {
  const { rows } = await db.query(
    `SELECT product_id, position, is_dominant, snapshot FROM product_displays
      WHERE respondent_id = $1 ORDER BY position ASC`,
    [respondentId],
  );
  return rows.map(camelRow);
}

/** Simpan seluruh katalog dalam satu INSERT (snapshot JSONB). */
export async function insertDisplays(db, respondentId, items) {
  if (items.length === 0) return;
  await db.query(
    `INSERT INTO product_displays (respondent_id, product_id, position, is_dominant, snapshot)
     SELECT $1, x.product_id, x.position, x.is_dominant, x.snapshot
       FROM jsonb_to_recordset($2::jsonb)
         AS x(product_id uuid, position int, is_dominant boolean, snapshot jsonb)`,
    [
      respondentId,
      JSON.stringify(
        items.map((i) => ({
          product_id: i.productId,
          position: i.position,
          is_dominant: i.isDominant,
          snapshot: i.snapshot,
        })),
      ),
    ],
  );
}

export async function findDisplay(db, respondentId, productId) {
  if (!isUuid(productId)) return null;
  const { rows } = await db.query(
    'SELECT snapshot FROM product_displays WHERE respondent_id = $1 AND product_id = $2',
    [respondentId, productId],
  );
  return rows[0] ? { snapshot: rows[0].snapshot } : null;
}

/** Subset `productIds` yang ada di katalog responden. ID bukan UUID tidak pernah cocok. */
export async function findCatalogProductIds(db, respondentId, productIds) {
  const ids = productIds.filter(isUuid);
  if (ids.length === 0) return new Set();
  const { rows } = await db.query(
    `SELECT product_id FROM product_displays
      WHERE respondent_id = $1 AND product_id = ANY($2::uuid[])`,
    [respondentId, ids],
  );
  return new Set(rows.map((r) => r.product_id));
}

/** Isi keranjang + snapshot katalog, urut `add_seq`. */
export async function listCart(db, respondentId) {
  const { rows } = await db.query(
    `SELECT c.product_id, c.qty, c.add_seq, d.snapshot
       FROM cart_items c
       JOIN product_displays d
         ON d.respondent_id = c.respondent_id AND d.product_id = c.product_id
      WHERE c.respondent_id = $1
      ORDER BY c.add_seq ASC`,
    [respondentId],
  );
  return rows.map(camelRow);
}

export async function findCartItem(db, respondentId, productId) {
  const { rows } = await db.query(
    'SELECT id, qty, add_seq FROM cart_items WHERE respondent_id = $1 AND product_id = $2',
    [respondentId, productId],
  );
  return camelRow(rows[0]);
}

export async function deleteCartItem(db, id) {
  await db.query('DELETE FROM cart_items WHERE id = $1', [id]);
}

export async function updateCartQty(db, id, qty) {
  await db.query('UPDATE cart_items SET qty = $2 WHERE id = $1', [id, qty]);
}

/** Tambah item dengan `add_seq` = max + 1 (aman karena baris responden dikunci). */
export async function insertCartItem(db, respondentId, productId, qty) {
  const { rows } = await db.query(
    `INSERT INTO cart_items (respondent_id, product_id, qty, add_seq)
     SELECT $1, $2, $3, COALESCE(max(add_seq), 0) + 1 FROM cart_items WHERE respondent_id = $1
     RETURNING add_seq`,
    [respondentId, productId, qty],
  );
  return rows[0].add_seq;
}

export async function findOrderId(db, respondentId) {
  const { rows } = await db.query('SELECT id FROM orders WHERE respondent_id = $1', [respondentId]);
  return rows[0]?.id ?? null;
}

export async function insertOrder(db, o) {
  const { rows } = await db.query(
    `INSERT INTO orders (respondent_id, saldo_awal, total_belanja, sisa_saldo, jumlah_item,
       kriteria_dominan, kategori_dominan)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [
      o.respondentId,
      o.saldoAwal,
      o.totalBelanja,
      o.sisaSaldo,
      o.jumlahItem,
      o.kriteriaDominan,
      o.kategoriDominan,
    ],
  );
  return rows[0].id;
}

const ORDER_ITEM_COLUMNS = [
  ['product_id', 'productId', 'uuid'],
  ['kode', 'kode', 'text'],
  ['grup', 'grup', 'text'],
  ['nama', 'nama', 'text'],
  ['kategori', 'kategori', 'text'],
  ['gender_tag', 'genderTag', 'gender_tag'],
  ['kriteria', 'kriteria', 'product_criteria'],
  ['harga_normal', 'hargaNormal', 'int'],
  ['harga_final', 'hargaFinal', 'int'],
  ['qty', 'qty', 'int'],
  ['subtotal', 'subtotal', 'int'],
  ['add_seq', 'addSeq', 'int'],
];

/** Semua item order dalam satu INSERT (nilai beku dari snapshot). */
export async function insertOrderItems(db, orderId, items) {
  const cols = ORDER_ITEM_COLUMNS.map(([c]) => c).join(', ');
  const defs = ORDER_ITEM_COLUMNS.map(([c, , t]) => `${c} ${t}`).join(', ');
  await db.query(
    `INSERT INTO order_items (order_id, ${cols})
     SELECT $1, ${cols} FROM jsonb_to_recordset($2::jsonb) AS x(${defs})`,
    [
      orderId,
      JSON.stringify(
        items.map((i) => Object.fromEntries(ORDER_ITEM_COLUMNS.map(([c, k]) => [c, i[k]]))),
      ),
    ],
  );
}

export async function completeShopping(db, respondentId) {
  await db.query(
    `UPDATE respondents SET status = 'COMPLETED', finished_at = now(), last_active_at = now()
      WHERE id = $1 AND status = 'SHOPPING'`,
    [respondentId],
  );
}

export async function findReceipt(db, respondentId) {
  const { rows } = await db.query(
    `SELECT id, created_at, saldo_awal, total_belanja, sisa_saldo, jumlah_item
       FROM orders WHERE respondent_id = $1`,
    [respondentId],
  );
  if (!rows[0]) return null;
  const order = camelRow(rows[0]);
  const { rows: items } = await db.query(
    `SELECT product_id, kode, nama, kategori, harga_final, qty, subtotal
       FROM order_items WHERE order_id = $1 ORDER BY add_seq ASC`,
    [order.id],
  );
  return { ...order, items: items.map(camelRow) };
}
