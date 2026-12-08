<script setup>
import { formatOngkir } from '@survei/shared/format.js';
import { formatRupiah } from '@survei/shared/money.js';
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { getReceipt } from '@/api/shop.js';
import LoadingState from '@/components/common/LoadingState.vue';

const router = useRouter();
const receipt = ref(null);
const error = ref(null);

onMounted(async () => {
  try {
    receipt.value = await getReceipt();
  } catch (e) {
    if (e.status === 401) return router.replace('/');
    if (e.status === 403 && e.details?.nextRoute) return router.replace(e.details.nextRoute);
    error.value = e.code === 'NETWORK_ERROR' ? 'Gagal memuat struk.' : e.message;
  }
});

const formattedDate = computed(() => {
  const dt = new Date(receipt.value?.createdAt);
  return Number.isNaN(dt.getTime())
    ? '-'
    : dt.toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'medium' });
});
</script>

<template>
  <main class="mx-auto w-full max-w-lg px-4 py-8 sm:px-6 sm:py-10">
    <p v-if="error" class="py-10 text-center text-sm text-destructive" role="alert">{{ error }}</p>
    <LoadingState v-else-if="!receipt" label="Memuat struk..." class="py-10 text-center text-sm" />
    <div v-else class="space-y-6 rounded-3xl border bg-card p-6 shadow-sm">
      <div class="space-y-1 text-center">
        <p
          class="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800"
        >
          Simulasi Selesai
        </p>
        <h1 class="text-2xl font-bold tracking-tight">Terima Kasih!</h1>
        <p class="text-sm text-muted-foreground">Struk belanja simulasi Anda telah tercatat.</p>
      </div>

      <dl class="space-y-2 rounded-2xl border bg-muted/40 p-4 text-xs">
        <div class="flex justify-between gap-3">
          <dt class="text-muted-foreground">Waktu transaksi</dt>
          <dd class="text-right font-medium">{{ formattedDate }}</dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="text-muted-foreground">ID Transaksi</dt>
          <dd class="font-mono">{{ receipt.orderId.slice(-8) }}</dd>
        </div>
      </dl>

      <section class="space-y-3">
        <h2 class="text-sm font-semibold">Daftar Belanja</h2>
        <ul class="max-h-72 divide-y overflow-y-auto rounded-xl border text-xs">
          <li
            v-for="it in receipt.items"
            :key="it.productId"
            class="flex items-center justify-between gap-2 p-3"
          >
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ it.nama }}</p>
              <p class="text-muted-foreground">{{ it.qty }} x {{ formatRupiah(it.hargaSatuan) }}</p>
              <p class="text-muted-foreground">{{ formatOngkir(it.ongkir) }}</p>
            </div>
            <p class="font-semibold tabular-nums">{{ formatRupiah(it.subtotal) }}</p>
          </li>
        </ul>
      </section>

      <dl class="space-y-2 rounded-2xl border bg-muted/40 p-4 text-sm">
        <div class="flex justify-between">
          <dt class="text-muted-foreground">Saldo awal</dt>
          <dd class="font-medium tabular-nums">{{ formatRupiah(receipt.saldoAwal) }}</dd>
        </div>
        <div class="flex justify-between">
          <dt class="text-muted-foreground">Harga barang</dt>
          <dd class="font-medium tabular-nums">{{ formatRupiah(receipt.totalBarang) }}</dd>
        </div>
        <div class="flex justify-between">
          <dt class="text-muted-foreground">Ongkir</dt>
          <dd class="font-medium tabular-nums" data-testid="receipt-ongkir">
            {{ receipt.totalOngkir === 0 ? 'Gratis' : formatRupiah(receipt.totalOngkir) }}
          </dd>
        </div>
        <div class="flex justify-between">
          <dt class="text-muted-foreground">Total bayar</dt>
          <dd class="font-medium tabular-nums" data-testid="receipt-total">
            {{ formatRupiah(receipt.totalBelanja) }}
          </dd>
        </div>
        <div class="flex justify-between border-t pt-2 font-bold">
          <dt>Sisa saldo</dt>
          <dd class="tabular-nums" data-testid="receipt-sisa">
            {{ formatRupiah(receipt.sisaSaldo) }}
          </dd>
        </div>
      </dl>

      <p class="text-center text-xs text-muted-foreground">
        Penelitian perilaku belanja marketplace ini telah selesai. Anda dapat menutup halaman ini.
      </p>
    </div>
  </main>
</template>
