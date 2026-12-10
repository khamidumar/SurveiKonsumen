<script setup>
import { useQuery } from '@tanstack/vue-query';
import { formatRupiah } from '@survei/shared/money.js';
import { nextTick, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { getCart } from '@/api/shop.js';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

/** Pengantar simulasi belanja. Nominal saldo diambil dari server (saldo awal responden). */
const router = useRouter();
const heading = ref(null);
const {
  data: cart,
  isPending,
  isError,
  refetch,
} = useQuery({
  queryKey: ['shop-intro-saldo'],
  queryFn: getCart,
});

onMounted(async () => {
  await nextTick();
  heading.value?.focus();
});
</script>

<template>
  <main class="mx-auto flex w-full max-w-2xl flex-col px-4 pb-10 pt-6 sm:px-6">
    <section class="rounded-lg border bg-card p-4 sm:p-6" aria-labelledby="simulasi-title">
      <h1
        id="simulasi-title"
        ref="heading"
        tabindex="-1"
        class="text-2xl font-bold tracking-tight outline-none"
      >
        Simulasi Belanja Online
      </h1>
      <div class="mt-4 space-y-3 text-base leading-relaxed">
        <p>
          Bayangkan kamu memiliki saldo sebesar
          <Skeleton v-if="isPending" class="inline-block h-5 w-24 align-middle" />
          <strong v-else-if="cart">{{ formatRupiah(cart.saldoAwal) }}</strong>
          <span v-else>sejumlah tertentu</span>
          yang dapat digunakan untuk berbelanja secara online.
        </p>
        <p v-if="isError" class="text-sm text-muted-foreground">
          Nominal saldo belum bisa dimuat.
          <button type="button" class="font-semibold underline" @click="refetch()">
            Coba lagi
          </button>
        </p>
        <p>
          Kamu diberikan kesempatan untuk menggunakan saldo tersebut untuk membeli berbagai produk
          sesuai dengan keinginan dan kebutuhanmu.
        </p>
        <p><em>Jika kamu berada dalam situasi tersebut, apa yang akan kamu lakukan?</em></p>
        <p>
          Pada simulasi berikut, tentukan pilihan belanjamu sebagaimana kamu mengambil keputusan
          saat berbelanja online dalam kehidupan sehari-hari.
        </p>
        <p>Tidak ada jawaban benar atau salah. Pilihlah berdasarkan keputusanmu sendiri.</p>
      </div>
      <Button size="lg" class="mt-6 w-full" @click="router.push('/belanja')">
        Mulai belanja
      </Button>
    </section>
  </main>
</template>
