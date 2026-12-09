import { ref } from 'vue';
import { toast } from 'vue-sonner';

import { getCart, setCartQty } from '@/api/shop.js';
import { qtyOf, withQty } from '@/lib/cart-state.js';

export const INSUFFICIENT_MESSAGE = 'Maaf, sisa uang dummy Anda tidak mencukupi.';

/**
 * Keranjang dengan pembaruan optimistis. Permintaan dijalankan berurutan agar balasan server
 * tidak saling menimpa; balasan terakhir (keranjang dari server) selalu menjadi state final.
 * Saat gagal, keranjang diambil ulang dari server (rollback ke kebenaran server).
 */
export function useShopCart({ onForbidden }) {
  const cart = ref(null);
  /** true selama masih ada pembaruan keranjang yang belum dibalas server. */
  const syncing = ref(false);
  let queue = Promise.resolve();
  let pending = 0;

  async function resync() {
    try {
      cart.value = await getCart();
    } catch {
      // state optimistis tetap; pemuatan berikutnya akan menyamakan
    }
  }

  function handleError(error) {
    if ((error.status === 401 || error.status === 403) && onForbidden(error)) return;
    if (error.code === 'INSUFFICIENT_BALANCE') {
      toast.error(INSUFFICIENT_MESSAGE, { id: 'insufficient-balance' });
    } else if (error.code === 'NETWORK_ERROR') toast.error('Gagal memperbarui keranjang.');
    else toast.error(error.message ?? 'Gagal memperbarui keranjang.');
  }

  function updateQty(product, qty) {
    if (!cart.value) return Promise.resolve();
    const max = cart.value.maxQtyPerProduct;
    const target = Math.max(0, Math.min(max, qty));
    const optimistic = withQty(cart.value, product, target);
    // Jangan pernah menampilkan saldo minus walau server belum membalas (tombol ditekan cepat).
    // Hanya penampilan: server tetap memvalidasi dan menjadi sumber kebenaran.
    if (optimistic.sisaSaldo < 0 && target > qtyOf(cart.value, product.id)) {
      toast.error(INSUFFICIENT_MESSAGE, { id: 'insufficient-balance' });
      return Promise.resolve();
    }
    cart.value = optimistic;
    pending += 1;
    syncing.value = true;
    queue = queue.then(async () => {
      try {
        const next = await setCartQty(product.id, target);
        if (pending === 1) cart.value = next;
      } catch (error) {
        handleError(error);
        await resync();
      } finally {
        pending -= 1;
        syncing.value = pending > 0;
      }
    });
    return queue;
  }

  return { cart, syncing, updateQty, resync };
}
