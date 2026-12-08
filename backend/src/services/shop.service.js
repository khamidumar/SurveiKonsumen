import { nextRouteForStatus } from '@survei/shared/constants.js';

import { withTransaction } from '../db/transaction.js';
import { getPool } from '../db/pool.js';
import { apiError } from '../lib/api-error.js';
import {
  cartTotals,
  cartView,
  ongkirFromSnapshot,
  priceFromSnapshot,
  toClientProduct,
} from '../lib/cart.js';
import { buildCatalog } from '../lib/catalog/index.js';
import { getLogger } from '../middleware/logger.js';
import { getSettings } from '../repositories/setting.repo.js';
import * as shop from '../repositories/shop.repo.js';
import { recordBehaviorEvent } from './behavior.service.js';

export const INSUFFICIENT_BALANCE_MESSAGE = 'Maaf, sisa uang dummy Anda tidak mencukupi.';

/** Status berubah sejak guard (request paralel) → 403 yang sama dengan guard. */
export function assertShopping(locked) {
  if (!locked) throw apiError('NOT_FOUND', 'Responden tidak ditemukan.');
  if (locked.status !== 'SHOPPING') {
    throw apiError('FORBIDDEN_STAGE', 'Tahap ini tidak tersedia untuk status Anda saat ini.', {
      status: locked.status,
      nextRoute: nextRouteForStatus(locked.status),
    });
  }
}

/**
 * Katalog dibuat sekali pada kunjungan pertama (PRD §10 langkah 5), di dalam transaksi yang
 * mengunci baris responden sehingga request paralel membaca katalog yang sama.
 */
async function ensureCatalog(respondentId) {
  const existing = await shop.listDisplays(getPool(), respondentId);
  if (existing.length > 0) return existing;

  return withTransaction(async (client) => {
    const locked = await shop.lockRespondent(client, respondentId);
    assertShopping(locked);
    const again = await shop.listDisplays(client, respondentId);
    if (again.length > 0) return again;

    const [settings, products] = await Promise.all([
      getSettings(client),
      shop.listCatalogCandidates(client),
    ]);
    const catalog = buildCatalog({
      seed: locked.seed,
      randomizeCatalogOrder: settings.randomizeCatalogOrder,
      products,
    });
    if (catalog.items.length === 0)
      getLogger().warn({ respondentId }, '[catalog] tidak ada produk aktif');
    await shop.insertDisplays(client, respondentId, catalog.items);
    await shop.markShoppingStarted(client, respondentId);
    return shop.listDisplays(client, respondentId);
  });
}

export async function getCatalog(respondent) {
  const displays = await ensureCatalog(respondent.id);
  const settings = await getSettings(getPool());
  return {
    products: displays
      .map((d) => toClientProduct(d.productId, d.position, d.snapshot))
      .filter(Boolean),
    saldoAwal: respondent.saldoAwal ?? 0,
    maxQtyPerProduct: settings.maxQtyPerProduct,
  };
}

export async function getCart(respondent) {
  const db = getPool();
  const [rows, settings] = await Promise.all([shop.listCart(db, respondent.id), getSettings(db)]);
  return cartView(rows, respondent.saldoAwal ?? 0, settings.maxQtyPerProduct);
}

/**
 * Total bayar (barang + ongkir) bila qty produk ini diganti `qty`. Harga dan ongkir dari
 * snapshot katalog; ongkir ditagih sekali per produk.
 */
async function totalWith(client, respondentId, productId, qty, hargaSatuan, ongkir) {
  const rows = await shop.listCart(client, respondentId);
  const items = rows
    .filter((r) => r.productId !== productId)
    .map((r) => ({
      hargaSatuan: priceFromSnapshot(r.snapshot),
      qty: r.qty,
      ongkir: ongkirFromSnapshot(r.snapshot),
    }));
  items.push({ hargaSatuan, qty, ongkir });
  return cartTotals(items).totalBelanja;
}

/** Terapkan perubahan qty; hasil `{ rejected }` bila saldo tidak cukup (event tetap dicatat). */
async function applyQty(client, ctx) {
  const { respondentId, productId, qty, saldoAwal, hargaSatuan, ongkir } = ctx;
  const existing = await shop.findCartItem(client, respondentId, productId);
  if (existing && existing.qty === qty) return null;
  if (qty === 0) {
    if (!existing) return null;
    await shop.deleteCartItem(client, existing.id);
    await recordBehaviorEvent(client, respondentId, {
      type: 'CART_REMOVE',
      productId,
      qty: existing.qty,
    });
    return null;
  }

  const newTotal = await totalWith(client, respondentId, productId, qty, hargaSatuan, ongkir);
  if (newTotal > saldoAwal) {
    await recordBehaviorEvent(client, respondentId, {
      type: 'INSUFFICIENT_BALANCE',
      productId,
      qty,
      meta: { saldoAwal, totalBelanja: newTotal, prevQty: existing?.qty ?? 0 },
    });
    return { saldoAwal, totalBelanja: newTotal, sisaSaldo: saldoAwal - newTotal };
  }

  if (existing) {
    await shop.updateCartQty(client, existing.id, qty);
    await recordBehaviorEvent(client, respondentId, {
      type: 'CART_QTY_CHANGE',
      productId,
      qty,
      meta: { prevQty: existing.qty },
    });
  } else {
    const addSeq = await shop.insertCartItem(client, respondentId, productId, qty);
    await recordBehaviorEvent(client, respondentId, {
      type: 'CART_ADD',
      productId,
      qty,
      meta: { addSeq },
    });
  }
  return null;
}

/**
 * PUT qty satu produk. Baris responden dikunci (`FOR UPDATE`) sehingga request paralel
 * diproses berurutan dan total tidak pernah melebihi saldo. Qty sama = tanpa perubahan.
 */
export async function setCartItem(respondent, productId, qty) {
  const result = await withTransaction(async (client) => {
    const locked = await shop.lockRespondent(client, respondent.id);
    assertShopping(locked);
    const saldoAwal = locked.saldoAwal ?? 0;
    const { maxQtyPerProduct } = await getSettings(client);
    if (qty > maxQtyPerProduct) {
      throw apiError(
        'QTY_EXCEEDS_LIMIT',
        `Maksimal pembelian untuk produk ini adalah ${maxQtyPerProduct} pcs.`,
        { maxQtyPerProduct },
      );
    }
    const display = await shop.findDisplay(client, respondent.id, productId);
    if (!display) throw apiError('PRODUCT_NOT_IN_CATALOG', 'Produk ini tidak ada di katalog Anda.');

    const rejected = await applyQty(client, {
      respondentId: respondent.id,
      productId,
      qty,
      saldoAwal,
      hargaSatuan: priceFromSnapshot(display.snapshot),
      ongkir: ongkirFromSnapshot(display.snapshot),
    });
    if (rejected) return { rejected };
    const rows = await shop.listCart(client, respondent.id);
    return { view: cartView(rows, saldoAwal, maxQtyPerProduct) };
  });
  if (result.rejected) {
    throw apiError('INSUFFICIENT_BALANCE', INSUFFICIENT_BALANCE_MESSAGE, result.rejected);
  }
  return result.view;
}
