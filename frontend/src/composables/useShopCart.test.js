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

describe('useShopCart: cocokkan dengan server sebelum checkout', () => {
  const withA = () => ({
    ...emptyCart(100000),
    sisaSaldo: 60000,
    items: [{ productId: 'p1', qty: 1 }],
    totalBelanja: 40000,
    jumlahItem: 1,
  });
  const PRODUCT_B = { ...PRODUCT, id: 'p2', kode: 'P2', hargaEfektif: 10000 };
  const offline = () => Object.assign(new Error('offline'), { status: 0, code: 'NETWORK_ERROR' });

  beforeEach(() => {
    toastError.mockReset();
    getCart.mockReset();
    setCartQty.mockReset();
  });

  it('menahan checkout selama server tidak bisa dihubungi', async () => {
    const { cart, updateQty, verify } = useShopCart({ onForbidden: () => false });
    cart.value = withA();
    setCartQty.mockRejectedValue(offline());
    getCart.mockRejectedValue(offline());
    await updateQty(PRODUCT_B, 1);

    expect(await verify()).toBe('failed');
  });

  it('menahan checkout bila layar berisi barang yang tidak pernah sampai ke server', async () => {
    const { cart, updateQty, verify } = useShopCart({ onForbidden: () => false });
    cart.value = withA();
    setCartQty.mockRejectedValue(offline());
    getCart.mockRejectedValueOnce(offline()).mockResolvedValue(withA());
    await updateQty(PRODUCT_B, 1);
    expect(cart.value.items).toHaveLength(2);

    expect(await verify()).toBe('changed');
    expect(cart.value.items).toEqual([{ productId: 'p1', qty: 1 }]);
    expect(await verify()).toBe('ok');
  });

  it('menahan checkout bila keranjang diubah dari tab lain', async () => {
    const { cart, verify } = useShopCart({ onForbidden: () => false });
    cart.value = withA();
    getCart.mockResolvedValue({ ...withA(), items: [{ productId: 'p1', qty: 3 }] });

    expect(await verify()).toBe('changed');
  });

  it('mengizinkan checkout bila isinya sama walau urutannya beda', async () => {
    const { cart, verify } = useShopCart({ onForbidden: () => false });
    const items = [
      { productId: 'p1', qty: 1 },
      { productId: 'p2', qty: 2 },
    ];
    cart.value = { ...withA(), items };
    getCart.mockResolvedValue({ ...withA(), items: [...items].reverse() });

    expect(await verify()).toBe('ok');
  });
});
