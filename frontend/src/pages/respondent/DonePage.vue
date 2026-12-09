<script setup>
import { Check } from '@lucide/vue';
import { formatOngkir } from '@survei/shared/format.js';
import { useQuery } from '@tanstack/vue-query';
import { formatRupiah } from '@survei/shared/money.js';
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { getMe } from '@/api/respondent.js';
import { getReceipt } from '@/api/shop.js';
import LoadingState from '@/components/common/LoadingState.vue';

const router = useRouter();
// Guard router sudah memuat ['me']; hanya membaca cache untuk sapaan.
const { data: me } = useQuery({ queryKey: ['me'], queryFn: getMe });
const firstName = computed(() => me.value?.respondent.nama.split(' ')[0] ?? '');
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
  <main class="mx-auto w-full max-w-lg px-4 py-8 sm:py-10">
    <p v-if="error" class="py-10 text-center text-sm text-destructive" role="alert">{{ error }}</p>
    <LoadingState v-else-if="!receipt" label="Memuat struk..." class="py-10 text-center text-sm" />
    <template v-else>
      <div class="text-center">
        <p
          class="mb-2 flex items-center justify-center gap-1.5 text-sm font-semibold text-emerald-700"
        >
          <Check class="size-4" :stroke-width="2.5" aria-hidden="true" />
          Ketiga tahap selesai
        </p>
        <h1 class="text-2xl font-bold tracking-tight">
          {{ firstName ? `Terima kasih, ${firstName}` : 'Terima kasih' }}
        </h1>
        <p class="mt-1 text-sm text-muted-foreground">
          Struk simulasi belanja Anda sudah tercatat. Halaman ini boleh ditutup.
        </p>
      </div>

      <!-- Garis putus-putus = sobekan struk; memisahkan identitas, daftar barang, dan total. -->
      <section class="mt-5 rounded-lg border bg-card px-4 py-5 sm:px-6" aria-label="Struk belanja">
        <dl class="space-y-1.5 text-[0.8125rem]">
          <div class="flex justify-between gap-4">
            <dt class="whitespace-nowrap text-muted-foreground">Waktu transaksi</dt>
            <dd class="text-right">{{ formattedDate }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="whitespace-nowrap text-muted-foreground">ID transaksi</dt>
            <dd class="font-mono">{{ receipt.orderId.slice(-8) }}</dd>
          </div>
        </dl>

        <hr class="my-4 border-dashed border-input" />

        <h2 class="sr-only">Daftar belanja</h2>
        <ul class="max-h-80 space-y-3 overflow-y-auto text-sm">
          <li
            v-for="it in receipt.items"
            :key="it.productId"
            class="flex items-start justify-between gap-4"
          >
            <div class="min-w-0 flex-1">
              <p class="truncate">{{ it.nama }}</p>
              <p class="text-xs tabular-nums text-muted-foreground">
                {{ it.qty }} x {{ formatRupiah(it.hargaSatuan) }} · {{ formatOngkir(it.ongkir) }}
              </p>
            </div>
            <p class="font-semibold tabular-nums">{{ formatRupiah(it.subtotal) }}</p>
          </li>
        </ul>

        <hr class="my-4 border-dashed border-input" />

        <dl class="space-y-1.5 text-[0.8125rem] tabular-nums">
          <div class="flex justify-between gap-4">
            <dt class="text-muted-foreground">Saldo awal</dt>
            <dd>{{ formatRupiah(receipt.saldoAwal) }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-muted-foreground">Harga barang</dt>
            <dd>{{ formatRupiah(receipt.totalBarang) }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-muted-foreground">Ongkir</dt>
            <dd data-testid="receipt-ongkir">
              {{ receipt.totalOngkir === 0 ? 'Gratis' : formatRupiah(receipt.totalOngkir) }}
            </dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-muted-foreground">Total bayar</dt>
            <dd data-testid="receipt-total">{{ formatRupiah(receipt.totalBelanja) }}</dd>
          </div>
          <div class="flex justify-between gap-4 pt-1 text-base font-bold">
            <dt>Sisa saldo</dt>
            <dd data-testid="receipt-sisa">{{ formatRupiah(receipt.sisaSaldo) }}</dd>
          </div>
        </dl>
      </section>
    </template>
  </main>
</template>
