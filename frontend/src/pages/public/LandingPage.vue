<script setup>
import { useQuery } from '@tanstack/vue-query';
import { computed } from 'vue';
import { RouterLink } from 'vue-router';

import { getPublicStatus } from '@/api/respondent.js';
import BrandLogo from '@/components/BrandLogo.vue';
import IntroBox from '@/components/respondent/IntroBox.vue';
import { Button } from '@/components/ui/button';

const { data: status } = useQuery({ queryKey: ['public-status'], queryFn: getPublicStatus });
// Sama dengan aplikasi lama: bila status belum/tidak terbaca, anggap survei dibuka.
const surveyOpen = computed(() => status.value?.surveyOpen ?? true);

// Urutan nyata pengisian (tiga tahap), dengan penanda angka yang sama seperti header tahap.
const FLOW = [
  {
    title: 'Data diri',
    text: 'Nama, tanggal lahir, jenis kelamin, rentang pendapatan, dan satu pertanyaan PayLater. Tanpa akun.',
  },
  { title: 'Survei', text: 'Pilih jawaban yang paling sesuai. Jawaban tersimpan otomatis.' },
  { title: 'Simulasi belanja', text: 'Pilih produk dengan saldo dummy, lalu terima struknya.' },
];
</script>

<template>
  <div class="stamp-page">
    <IntroBox />
    <main class="mx-auto w-full max-w-xl px-4 py-8 sm:py-16">
      <div class="stamp-paper">
        <BrandLogo show-name class="mb-6 uppercase" />
        <h1 class="stamp-title">Survei konsumen dan simulasi belanja marketplace</h1>
        <p class="mt-3 text-muted-foreground">
          Isi survei singkat tentang kebiasaan belanja online, lalu coba belanja dengan uang dummy.
          Perkiraan waktu sekitar 10 menit.
        </p>

        <ol class="my-7 grid gap-3" aria-label="Urutan pengisian">
          <li
            v-for="(step, i) in FLOW"
            :key="step.title"
            class="grid grid-cols-[2.5rem_1fr] items-start gap-3"
          >
            <span
              class="grid size-10 place-items-center border-[3px] bg-surface text-base font-extrabold"
              aria-hidden="true"
            >
              {{ i + 1 }}
            </span>
            <div>
              <h2 class="text-[0.9375rem] font-extrabold uppercase">{{ step.title }}</h2>
              <p class="text-sm text-muted-foreground">{{ step.text }}</p>
            </div>
          </li>
        </ol>

        <div class="grid gap-3">
          <Button v-if="surveyOpen" as-child size="lg">
            <RouterLink to="/mulai">Mulai isi survei</RouterLink>
          </Button>
          <Button v-else as-child size="lg" variant="secondary">
            <RouterLink to="/ditutup">Survei ditutup</RouterLink>
          </Button>
          <Button as-child size="lg" variant="outline">
            <RouterLink to="/lanjutkan">Lanjutkan dengan kode</RouterLink>
          </Button>
        </div>

        <p class="mt-5 text-xs text-muted-foreground">
          Data Anda hanya dipakai untuk penelitian dan tidak dibagikan ke pihak lain.
        </p>
      </div>
    </main>
  </div>
</template>
