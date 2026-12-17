import { withTransaction } from '../db/transaction.js';
import { getPool } from '../db/pool.js';
import { apiError } from '../lib/api-error.js';
import { cartTotals, ongkirFromSnapshot, priceFromSnapshot } from '../lib/cart.js';
import { computeDominantCriteria, computeDominantKategori } from '../lib/order-dominance.js';
import { getSettings } from '../repositories/setting.repo.js';
import * as shop from '../repositories/shop.repo.js';
import { recordBehaviorEvent } from './behavior.service.js';
import { assertShopping, INSUFFICIENT_BALANCE_MESSAGE } from './shop.service.js';

const done = (orderId, idempotent) => ({ ok: true, orderId, idempotent, nextRoute: '/selesai' });

/** Baris keranjang → item order beku (nilai dari snapshot katalog, bukan produk saat ini). */
function toOrderItem(row) {
  const s = row.snapshot;
  const hargaFinal = priceFromSnapshot(s);
  return {
    productId: row.productId,
    kode: String(s.kode ?? ''),
    grup: String(s.grup ?? ''),
    nama: String(s.nama ?? ''),
    kategori: String(s.kategori ?? ''),
    kriteria: s.kriteria ?? 'LAINNYA',
    hargaNormal: s.hargaNormal,
    hargaFinal,
    qty: row.qty,
    subtotal: hargaFinal * row.qty,
    ongkir: ongkirFromSnapshot(s),
    addSeq: row.addSeq,
  };
}

async function createOrder(client, respondentId, saldoAwal) {
  const rows = await shop.listCart(client, respondentId);
  if (rows.length === 0) throw apiError('EMPTY_CART', 'Keranjang masih kosong.');
  const items = rows.map(toOrderItem);
  // Batas bisa diturunkan admin setelah keranjang terisi.
  const { maxQtyPerProduct } = await getSettings(client);
  if (items.some((i) => i.qty > maxQtyPerProduct)) {
    throw apiError(
      'QTY_EXCEEDS_LIMIT',
      `Maksimal pembelian per produk sekarang ${maxQtyPerProduct} pcs. Kurangi dulu jumlah di keranjang.`,
      { maxQtyPerProduct },
    );
  }
  const {
    totalBelanja: total,
    totalOngkir,
    jumlahItem,
  } = cartTotals(items.map((i) => ({ hargaSatuan: i.hargaFinal, qty: i.qty, ongkir: i.ongkir })));

  if (total > saldoAwal) {
    await recordBehaviorEvent(client, respondentId, {
      type: 'INSUFFICIENT_BALANCE',
      meta: { saldoAwal, totalBelanja: total },
    });
    return { rejected: { saldoAwal, totalBelanja: total } };
  }

  const orderId = await shop.insertOrder(client, {
    respondentId,
    saldoAwal,
    totalBelanja: total,
    totalOngkir,
    sisaSaldo: saldoAwal - total,
    jumlahItem,
    kriteriaDominan: computeDominantCriteria(items),
    kategoriDominan: computeDominantKategori(items),
  });
  await shop.insertOrderItems(client, orderId, items);
  await shop.completeShopping(client, respondentId);
  await recordBehaviorEvent(client, respondentId, {
    type: 'STAGE_COMPLETE',
    meta: { stage: 'SHOPPING' },
  });
  await recordBehaviorEvent(client, respondentId, {
    type: 'CHECKOUT_SUCCESS',
    meta: { orderId, totalBelanja: total, jumlahItem },
  });
  return { orderId };
}

/**
 * Checkout atomik & idempoten: satu responden = maksimal satu order. Panggilan ulang
 * (termasuk paralel) setelah sukses mengembalikan order yang sama.
 */
export async function checkout(respondent) {
  if (respondent.status === 'COMPLETED') {
    const existing = await shop.findOrderId(getPool(), respondent.id);
    if (existing) return done(existing, true);
  }
  const result = await withTransaction(async (client) => {
    const locked = await shop.lockRespondent(client, respondent.id);
    const existing = locked ? await shop.findOrderId(client, respondent.id) : null;
    if (existing) return { orderId: existing, idempotent: true };
    assertShopping(locked);
    return createOrder(client, respondent.id, locked.saldoAwal ?? 0);
  });
  if (result.rejected) {
    throw apiError('INSUFFICIENT_BALANCE', INSUFFICIENT_BALANCE_MESSAGE, result.rejected);
  }
  return done(result.orderId, Boolean(result.idempotent));
}

export async function getReceipt(respondent) {
  const order = await shop.findReceipt(getPool(), respondent.id);
  if (!order) throw apiError('NOT_FOUND', 'Struk tidak ditemukan.');
  return {
    orderId: order.id,
    createdAt: order.createdAt,
    saldoAwal: order.saldoAwal,
    totalBelanja: order.totalBelanja,
    totalOngkir: order.totalOngkir,
    totalBarang: order.totalBelanja - order.totalOngkir,
    sisaSaldo: order.sisaSaldo,
    jumlahItem: order.jumlahItem,
    items: order.items.map((it) => ({
      productId: it.productId,
      kode: it.kode,
      nama: it.nama,
      kategori: it.kategori,
      hargaSatuan: it.hargaFinal,
      qty: it.qty,
      subtotal: it.subtotal,
      ongkir: it.ongkir,
    })),
  };
}
