<script setup>
import { formatOngkir } from '@survei/shared/format.js';
import { useQuery } from '@tanstack/vue-query';
import { formatRupiah } from '@survei/shared/money.js';
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { getMe } from '@/api/respondent.js';
import { getReceipt } from '@/api/shop.js';
import ErrorState from '@/components/common/ErrorState.vue';
import LoadingState from '@/components/common/LoadingState.vue';

const router = useRouter();
// Guard router sudah memuat ['me']; hanya membaca cache untuk sapaan.
const { data: me } = useQuery({ queryKey: ['me'], queryFn: getMe });
const firstName = computed(() => me.value?.respondent.nama.split(' ')[0] ?? '');
const receipt = ref(null);
const error = ref(null);

async function loadReceipt() {
  error.value = null;
  try {
    receipt.value = await getReceipt();
  } catch (e) {
    if (e.status === 401) return router.replace('/sesi-berakhir');
    if (e.status === 403 && e.details?.nextRoute) return router.replace(e.details.nextRoute);
    error.value =
      e.code === 'NETWORK_ERROR'
        ? 'Koneksi terputus. Pesanan Anda sudah tercatat; struk akan tampil setelah koneksi pulih.'
        : e.message;
  }
}

onMounted(loadReceipt);

const formattedDate = computed(() => {
  const dt = new Date(receipt.value?.createdAt);
  return Number.isNaN(dt.getTime())
    ? '-'
    : dt.toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'medium' });
});
</script>

<template>
  <main class="mx-auto w-full max-w-lg px-4 py-8 sm:py-10">
    <div v-if="error" class="stamp-paper">
      <ErrorState
        class="py-8 text-center text-sm"
        title="Struk belum bisa dimuat"
        :message="error"
        @retry="loadReceipt"
      />
    </div>
    <div v-else-if="!receipt" class="stamp-paper">
      <LoadingState label="Memuat struk..." class="py-10 text-center text-sm" />
    </div>
    <template v-else>
      <!-- Celah printer; struk keluar dari bawahnya. -->
      <div class="relative z-10 h-[18px] rounded-full bg-black/50" aria-hidden="true" />
      <div class="-mt-2 overflow-hidden px-2.5">
        <!-- Garis putus-putus = sobekan struk; memisahkan identitas, daftar barang, dan total. -->
        <section
          class="receipt bg-card px-4 pb-9 pt-7 font-mono text-foreground sm:px-6"
          aria-label="Struk belanja"
        >
          <p
            class="mb-4 text-center text-base font-bold uppercase tracking-[0.2em]"
            aria-hidden="true"
          >
            Struk belanja
          </p>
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

          <div class="flex justify-center pb-2 pt-7" aria-hidden="true">
            <span
              class="lunas stamp-mark stamp-slam font-sans text-[2.5rem]"
              data-testid="stamp-lunas"
            >
              Lunas
            </span>
          </div>
          <div class="barcode mx-auto mt-4 h-10 max-w-[13.75rem]" aria-hidden="true" />
        </section>
      </div>

      <ul class="mt-6 flex flex-wrap justify-center gap-2.5" aria-hidden="true">
        <li
          v-for="word in ['Data diri lengkap', 'Tuntas', 'Lunas']"
          :key="word"
          class="border-[5px] border-double border-[hsl(var(--stamp-ink))] bg-white px-3 py-1.5 text-sm font-black uppercase tracking-[0.15em] text-[hsl(var(--stamp-ink))]"
        >
          {{ word }}
        </li>
      </ul>

      <div class="mt-5 text-center text-white">
        <h1 class="text-2xl font-extrabold tracking-tight">
          {{ firstName ? `Terima kasih, ${firstName}` : 'Terima kasih' }}
        </h1>
        <p class="mt-1 text-sm font-bold">Ketiga tahap selesai</p>
        <p class="mt-1 text-sm">
          Struk simulasi belanja Anda sudah tercatat. Halaman ini boleh ditutup.
        </p>
      </div>
    </template>
  </main>
</template>

<style scoped>
.receipt {
  animation: print 1.5s steps(16) both;
  mask: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 18px 100%;
}

.lunas {
  animation-delay: 1.6s;
}

.barcode {
  background: repeating-linear-gradient(
    90deg,
    currentcolor 0 2px,
    #fff 2px 4px,
    currentcolor 4px 7px,
    #fff 7px 9px,
    currentcolor 9px 10px,
    #fff 10px 14px
  );
}

@keyframes print {
  from {
    transform: translateY(-100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .receipt {
    animation: none;
  }
}
</style>
