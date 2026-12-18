<script setup>
import { useQueryClient } from '@tanstack/vue-query';
import { formatRupiah } from '@survei/shared/money.js';
import { ShoppingCart } from '@lucide/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { toast } from 'vue-sonner';

import { checkout, getCart, getCatalog } from '@/api/shop.js';
import CartSheet from '@/components/shop/CartSheet.vue';
import ProductCard from '@/components/shop/ProductCard.vue';
import ProductQuickView from '@/components/shop/ProductQuickView.vue';
import WalletSummary from '@/components/shop/WalletSummary.vue';
import ErrorState from '@/components/common/ErrorState.vue';
import LoadingState from '@/components/common/LoadingState.vue';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useBehaviorLog } from '@/composables/useBehaviorLog.js';
import { useBeforeUnload } from '@/composables/useBeforeUnload.js';
import { useShopCart } from '@/composables/useShopCart.js';
import { categoriesOf, qtyOf } from '@/lib/cart-state.js';
import { MAX_DURATION_MS } from '@survei/shared/validators/event.js';

const router = useRouter();
const queryClient = useQueryClient();
const loading = ref(true);
const loadError = ref(null);
const products = ref([]);
const activeCategory = ref('Semua');
const quickView = ref(null);
const cartOpen = ref(false);
const confirmOpen = ref(false);
const checkingOut = ref(false);

/** 401 → halaman sesi berakhir, 403 → tahap yang benar. true bila sudah dialihkan. */
function redirectForStatus(error) {
  if (error.status === 401) {
    router.replace('/sesi-berakhir');
    return true;
  }
  if (error.status === 403 && error.details?.nextRoute) {
    router.replace(error.details.nextRoute);
    return true;
  }
  return false;
}

const { cart, syncing, updateQty, verify } = useShopCart({ onForbidden: redirectForStatus });
useBeforeUnload();
const { track, addFinalizer, flush } = useBehaviorLog();

// Tampilan produk yang sedang terbuka: { productId, startedAt }.
let view = null;

function endView() {
  if (!view) return;
  const durationMs = Math.min(MAX_DURATION_MS, Math.max(1, Date.now() - view.startedAt));
  track('PRODUCT_VIEW_CLOSE', { productId: view.productId, durationMs });
  view = null;
}

function openQuickView(product) {
  if (view?.productId !== product.id) {
    endView();
    view = { productId: product.id, startedAt: Date.now() };
    track('PRODUCT_VIEW_OPEN', { productId: product.id });
  }
  quickView.value = product;
}

function closeQuickView() {
  endView();
  quickView.value = null;
}

// Tab ditutup/disembunyikan saat quick view terbuka: PRODUCT_VIEW_CLOSE tetap terkirim,
// dan tampilan baru dimulai lagi bila responden kembali ke tab itu.
const removeFinalizer = addFinalizer(endView);
function resumeView() {
  if (document.visibilityState === 'visible' && quickView.value) openQuickView(quickView.value);
}
document.addEventListener('visibilitychange', resumeView);
onBeforeUnmount(() => {
  endView();
  removeFinalizer();
  document.removeEventListener('visibilitychange', resumeView);
});

function selectCategory(kategori) {
  if (kategori === activeCategory.value) return;
  track('CATEGORY_FILTER', { meta: { kategori } });
  activeCategory.value = kategori;
}

async function openConfirm() {
  // Jangan minta persetujuan atas isi yang belum tentu sama dengan yang tersimpan di server.
  const result = await verify();
  if (result === 'redirected') return;
  if (result === 'failed') {
    toast.error('Keranjang belum bisa dicek. Periksa koneksi internet, lalu coba lagi.');
    return;
  }
  if (result === 'changed') {
    toast.error('Isi keranjang berubah. Periksa lagi sebelum checkout.');
    return;
  }
  track('CHECKOUT_CONFIRM_OPEN');
  confirmOpen.value = true;
}

function onConfirmOpenChange(open) {
  if (checkingOut.value || open) return;
  track('CHECKOUT_CONFIRM_CANCEL');
  confirmOpen.value = false;
}

/** Kirim antrean event sebelum checkout (status berubah COMPLETED → event diabaikan server). */
function flushBeforeCheckout() {
  return Promise.race([flush(), new Promise((resolve) => setTimeout(resolve, 1000))]);
}

const categories = computed(() => categoriesOf(products.value));
const visibleProducts = computed(() =>
  activeCategory.value === 'Semua'
    ? products.value
    : products.value.filter((p) => p.kategori === activeCategory.value),
);
const maxQty = computed(() => cart.value?.maxQtyPerProduct ?? 0);

async function load() {
  loading.value = true;
  loadError.value = null;
  try {
    const [catalog, cartData] = await Promise.all([getCatalog(), getCart()]);
    products.value = catalog.products;
    cart.value = cartData;
  } catch (error) {
    if (redirectForStatus(error)) return;
    loadError.value = error.code === 'NETWORK_ERROR' ? 'Gagal memuat data belanja.' : error.message;
  } finally {
    loading.value = false;
  }
}

onMounted(load);

function productFor(item) {
  return products.value.find((p) => p.id === item.productId) ?? { id: item.productId };
}

async function onCheckout() {
  checkingOut.value = true;
  try {
    await flushBeforeCheckout();
    const data = await checkout();
    confirmOpen.value = false;
    queryClient.removeQueries({ queryKey: ['me'] });
    await router.replace(data?.nextRoute ?? '/selesai');
  } catch (error) {
    if (redirectForStatus(error)) return;
    if (error.code === 'EMPTY_CART') toast.error('Keranjang masih kosong.');
    else toast.error(error.code === 'NETWORK_ERROR' ? 'Gagal checkout.' : error.message);
  } finally {
    checkingOut.value = false;
  }
}
</script>

<template>
  <main
    :class="['mx-auto w-full max-w-6xl px-4 pb-6 sm:px-6', cart?.jumlahItem > 0 && 'max-md:pb-28']"
  >
    <div v-if="loading" class="stamp-paper mx-auto mt-6 max-w-xl">
      <LoadingState label="Memuat katalog..." class="py-10 text-center text-sm" />
    </div>
    <div v-else-if="loadError || !cart" class="stamp-paper mx-auto mt-6 max-w-xl">
      <ErrorState
        :message="loadError ?? 'Data tidak tersedia.'"
        class="py-10 text-center text-sm"
        @retry="load"
      />
    </div>
    <template v-else>
      <h1 class="sr-only">Simulasi belanja</h1>
      <div class="sticky top-14 z-20 mt-4 border-[3px] bg-background p-3">
        <WalletSummary :cart="cart">
          <template #action>
            <!-- aria-label memuat teks yang terlihat ("Keranjang 1") agar lolos WCAG 2.5.3. -->
            <Button
              type="button"
              variant="outline"
              class="shrink-0 px-3 sm:px-4"
              :aria-label="`Keranjang ${cart.jumlahItem} barang`"
              @click="cartOpen = true"
            >
              <ShoppingCart aria-hidden="true" />
              <!-- Spasi di dalam span: Vue membuang spasi antar-elemen, teks harus "Keranjang 1". -->
              <span class="hidden sm:inline">Keranjang&#32;</span>
              <span
                class="inline-grid h-[22px] min-w-[22px] place-items-center bg-primary px-1.5 text-xs tabular-nums text-primary-foreground"
              >
                {{ cart.jumlahItem }}
              </span>
            </Button>
          </template>
        </WalletSummary>
      </div>

      <div
        class="-mx-4 flex gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none] sm:-mx-6 sm:flex-wrap sm:px-6"
        role="group"
        aria-label="Filter kategori"
      >
        <button
          v-for="c in categories"
          :key="c"
          type="button"
          :class="[
            'min-h-11 shrink-0 border-[3px] px-4 text-sm font-extrabold transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            activeCategory === c
              ? 'border-primary bg-[hsl(var(--stamp-gold))] text-primary'
              : 'border-primary bg-background hover:bg-surface active:bg-muted',
          ]"
          :aria-pressed="activeCategory === c"
          @click="selectCategory(c)"
        >
          {{ c }}
        </button>
      </div>

      <p
        v-if="visibleProducts.length === 0"
        class="border-[3px] bg-card p-8 text-center text-sm text-muted-foreground"
      >
        Tidak ada produk di kategori ini.
      </p>
      <div v-else class="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
        <ProductCard
          v-for="(p, i) in visibleProducts"
          :key="p.id"
          :product="p"
          :low-priority="i >= 6"
          :qty="qtyOf(cart, p.id)"
          :max-qty="maxQty"
          @open="openQuickView(p)"
          @add="updateQty(p, qtyOf(cart, p.id) + 1)"
        />
      </div>

      <!-- HP: jalan pintas ke keranjang setelah ada barang (desktop memakai tombol di atas). -->
      <div
        v-if="cart.jumlahItem > 0"
        class="fixed inset-x-0 bottom-0 z-20 border-t-4 bg-background px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 md:hidden"
      >
        <Button
          type="button"
          size="lg"
          class="w-full justify-between !px-3 text-sm !tracking-normal"
          @click="cartOpen = true"
        >
          <span>Lihat keranjang ({{ cart.jumlahItem }})</span>
          <span class="tabular-nums">{{ formatRupiah(cart.totalBelanja) }}</span>
        </Button>
      </div>

      <ProductQuickView
        :product="quickView"
        :qty="quickView ? qtyOf(cart, quickView.id) : 0"
        :max-qty="maxQty"
        @close="closeQuickView"
        @change="updateQty(quickView, $event)"
      />

      <CartSheet
        v-model:open="cartOpen"
        :cart="cart"
        :syncing="syncing"
        @change="(item, qty) => updateQty(productFor(item), qty)"
        @checkout="openConfirm"
      />

      <AlertDialog :open="confirmOpen" @update:open="onConfirmOpenChange">
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Selesaikan pembelian?</AlertDialogTitle>
            <AlertDialogDescription>
              Setelah ini keranjang tidak bisa diubah. Total bayar Anda
              {{ formatRupiah(cart.totalBelanja)
              }}<template v-if="cart.totalOngkir > 0">
                (termasuk ongkir {{ formatRupiah(cart.totalOngkir) }})</template
              >.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel :disabled="checkingOut">Batal</AlertDialogCancel>
            <Button type="button" :disabled="checkingOut" @click="onCheckout">
              {{ checkingOut ? 'Memproses...' : 'Ya, selesaikan' }}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </template>
  </main>
</template>
