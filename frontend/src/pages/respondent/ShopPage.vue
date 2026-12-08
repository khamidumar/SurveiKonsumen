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

/** 401 → beranda, 403 → tahap yang benar. true bila sudah dialihkan. */
function redirectForStatus(error) {
  if (error.status === 401) {
    router.replace('/');
    return true;
  }
  if (error.status === 403 && error.details?.nextRoute) {
    router.replace(error.details.nextRoute);
    return true;
  }
  return false;
}

const { cart, syncing, updateQty } = useShopCart({ onForbidden: redirectForStatus });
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

// Tab ditutup/disembunyikan saat quick view terbuka: PRODUCT_VIEW_CLOSE tetap terkirim.
const removeFinalizer = addFinalizer(endView);
onBeforeUnmount(() => {
  endView();
  removeFinalizer();
});

function selectCategory(kategori) {
  if (kategori === activeCategory.value) return;
  track('CATEGORY_FILTER', { meta: { kategori } });
  activeCategory.value = kategori;
}

function openConfirm() {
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
  <main class="mx-auto w-full max-w-6xl px-4 pb-24 pt-4 sm:px-6">
    <LoadingState v-if="loading" label="Memuat katalog..." class="py-10 text-center text-sm" />
    <ErrorState
      v-else-if="loadError || !cart"
      :message="loadError ?? 'Data tidak tersedia.'"
      class="py-10 text-center text-sm"
      @retry="load"
    />
    <template v-else>
      <div
        class="sticky top-0 z-30 -mx-4 mb-4 border-b bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/85 sm:-mx-6 sm:px-6"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-xs font-medium text-primary">Langkah 3 dari 3</p>
            <h1 class="text-xl font-bold tracking-tight">Simulasi Belanja</h1>
            <p class="text-xs text-muted-foreground">
              Pilih produk sesuai preferensi Anda. Ini simulasi, bukan belanja sungguhan.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            class="relative min-h-11 shrink-0"
            :aria-label="`Keranjang, ${cart.jumlahItem} barang`"
            @click="cartOpen = true"
          >
            <ShoppingCart class="size-4" />
            Keranjang
            <span
              v-if="cart.jumlahItem > 0"
              class="inline-flex min-w-6 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-xs text-primary-foreground"
            >
              {{ cart.jumlahItem }}
            </span>
          </Button>
        </div>
        <WalletSummary :cart="cart" class="mt-3" />
      </div>

      <div class="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter kategori">
        <Button
          v-for="c in categories"
          :key="c"
          type="button"
          :variant="activeCategory === c ? 'default' : 'outline'"
          class="min-h-11 rounded-full px-4"
          :aria-pressed="activeCategory === c"
          @click="selectCategory(c)"
        >
          {{ c }}
        </Button>
      </div>

      <p
        v-if="visibleProducts.length === 0"
        class="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground"
      >
        Tidak ada produk di kategori ini.
      </p>
      <div v-else class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <ProductCard
          v-for="p in visibleProducts"
          :key="p.id"
          :product="p"
          :qty="qtyOf(cart, p.id)"
          :max-qty="maxQty"
          @open="openQuickView(p)"
          @add="updateQty(p, qtyOf(cart, p.id) + 1)"
        />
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
