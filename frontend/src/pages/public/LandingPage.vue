<script setup>
import { useQuery } from '@tanstack/vue-query';
import { computed } from 'vue';
import { RouterLink } from 'vue-router';

import { getPublicStatus } from '@/api/respondent.js';
import BrandLogo from '@/components/BrandLogo.vue';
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
  <div class="min-h-dvh bg-surface">
    <main class="mx-auto w-full max-w-xl px-5 py-12 sm:py-20">
      <BrandLogo show-name class="mb-6" />
      <h1 class="text-[1.75rem] font-bold leading-tight tracking-tight sm:text-4xl">
        Survei konsumen dan simulasi belanja marketplace
      </h1>
      <p class="mt-3 text-muted-foreground">
        Isi survei singkat tentang kebiasaan belanja online, lalu coba belanja dengan uang dummy.
        Perkiraan waktu sekitar 10 menit.
      </p>

      <ol class="my-8 ml-2.5 border-l border-input" aria-label="Urutan pengisian">
        <li v-for="(step, i) in FLOW" :key="step.title" class="relative pb-5 pl-6 last:pb-0">
          <span
            class="absolute -left-2.5 top-0.5 grid size-5 place-items-center rounded-full border border-input bg-background text-[11px] font-bold"
            aria-hidden="true"
          >
            {{ i + 1 }}
          </span>
          <h2 class="font-semibold">{{ step.title }}</h2>
          <p class="text-sm text-muted-foreground">{{ step.text }}</p>
        </li>
      </ol>

      <div class="grid gap-3 sm:grid-cols-2">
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
    </main>
  </div>
</template>
