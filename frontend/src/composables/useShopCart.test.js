import { beforeEach, describe, expect, it, vi } from 'vitest';

import { INSUFFICIENT_MESSAGE, useShopCart } from './useShopCart.js';

const toastError = vi.fn();
vi.mock('vue-sonner', () => ({ toast: { error: (...args) => toastError(...args) } }));

const getCart = vi.fn();
const setCartQty = vi.fn();
vi.mock('@/api/shop.js', () => ({
  getCart: (...args) => getCart(...args),
  setCartQty: (...args) => setCartQty(...args),
}));

const PRODUCT = {
  id: 'p1',
  nama: 'Oli',
  kode: 'P1',
  fotoUrl: null,
  hargaEfektif: 40000,
  ongkir: 0,
};

function emptyCart(saldoAwal) {
  return {
    saldoAwal,
    sisaSaldo: saldoAwal,
    maxQtyPerProduct: 10,
    items: [],
    totalBarang: 0,
    totalOngkir: 0,
    totalBelanja: 0,
    jumlahItem: 0,
  };
}

describe('useShopCart: saldo tidak boleh tampil minus', () => {
  beforeEach(() => {
    toastError.mockReset();
    getCart.mockReset();
    setCartQty.mockReset();
  });

  it('menolak tambah di klien bila total melebihi saldo, tanpa memanggil server', async () => {
    const { cart, updateQty } = useShopCart({ onForbidden: () => false });
    cart.value = emptyCart(100000); // 2 pcs = 80.000, pcs ke-3 = 120.000 > 100.000
    setCartQty.mockImplementation(async (_id, qty) => ({
      ...emptyCart(100000),
      sisaSaldo: 100000 - qty * 40000,
    }));

    // Tekan cepat tanpa menunggu balasan server.
    updateQty(PRODUCT, 1);
    updateQty(PRODUCT, 2);
    const seenMin = [cart.value.sisaSaldo];
    updateQty(PRODUCT, 3);
    updateQty(PRODUCT, 4);
    seenMin.push(cart.value.sisaSaldo);

    expect(Math.min(...seenMin)).toBeGreaterThanOrEqual(0);
    expect(cart.value.sisaSaldo).toBe(20000);
    expect(toastError).toHaveBeenCalledWith(INSUFFICIENT_MESSAGE, expect.anything());
    await new Promise((r) => setTimeout(r, 0));
    expect(setCartQty).toHaveBeenCalledTimes(2);
  });

  it('tetap mengizinkan mengurangi qty', () => {
    const { cart, updateQty } = useShopCart({ onForbidden: () => false });
    cart.value = emptyCart(100000);
    setCartQty.mockResolvedValue(emptyCart(100000));
    updateQty(PRODUCT, 2);
    updateQty(PRODUCT, 1);
    expect(cart.value.sisaSaldo).toBe(60000);
  });
});
