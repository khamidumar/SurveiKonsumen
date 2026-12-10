<script setup>
import { nextTick, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Button } from '@/components/ui/button';

/** Petunjuk pengisian: halaman baca sebelum soal pertama. Konten statis. */
const router = useRouter();
const heading = ref(null);

onMounted(async () => {
  await nextTick();
  heading.value?.focus();
});
</script>

<template>
  <main class="mx-auto flex w-full max-w-2xl flex-col px-4 pb-10 pt-6 sm:px-6">
    <section class="rounded-lg border bg-card p-4 sm:p-6" aria-labelledby="petunjuk-title">
      <h1
        id="petunjuk-title"
        ref="heading"
        tabindex="-1"
        class="text-2xl font-bold tracking-tight outline-none"
      >
        Petunjuk pengisian
      </h1>
      <div class="mt-4 space-y-3 text-base leading-relaxed">
        <p>
          Bacalah setiap pernyataan dengan teliti. Berikan jawaban berdasarkan pengalaman, pendapat,
          atau kebiasaan Anda saat berbelanja online.
        </p>
        <p>
          Jika pernyataan berkaitan dengan siaran langsung belanja online (live shopping), jawablah
          berdasarkan pengalaman Anda ketika menonton siaran tersebut.
        </p>
        <p>
          Pilih angka 1–6 sesuai tingkat persetujuan Anda, dari sangat tidak setuju hingga sangat
          setuju.
        </p>
      </div>
      <Button size="lg" class="mt-6 w-full" @click="router.push('/survei')">
        Lanjut ke survei
      </Button>
    </section>
  </main>
</template>
