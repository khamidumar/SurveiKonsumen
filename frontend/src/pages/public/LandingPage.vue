<script setup>
import { ClipboardList, ShoppingBag } from '@lucide/vue';
import { useQuery } from '@tanstack/vue-query';
import { computed } from 'vue';
import { RouterLink } from 'vue-router';

import { getPublicStatus } from '@/api/respondent.js';
import { Button } from '@/components/ui/button';

const { data: status } = useQuery({ queryKey: ['public-status'], queryFn: getPublicStatus });
// Sama dengan aplikasi lama: bila status belum/tidak terbaca, anggap survei dibuka.
const surveyOpen = computed(() => status.value?.surveyOpen ?? true);
</script>

<template>
  <main class="mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center gap-8 px-5 py-12">
    <div class="space-y-4">
      <span
        class="inline-flex items-center rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground"
      >
        Penelitian perilaku belanja
      </span>
      <h1 class="text-3xl font-bold tracking-tight sm:text-4xl">
        Survei Konsumen &amp; Simulasi Belanja Marketplace
      </h1>
      <p class="text-muted-foreground">
        Isi survei singkat tentang kebiasaan belanja online, lalu coba simulasi belanja memakai uang
        dummy. Perkiraan waktu ±10 menit.
      </p>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div class="rounded-2xl border bg-card p-5 shadow-sm">
        <ClipboardList class="mb-3 size-6 text-primary" aria-hidden="true" />
        <h2 class="font-semibold">Data diri &amp; survei</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Cukup nama, tanggal lahir, rentang pendapatan, dan satu pertanyaan soal PayLater. Tanpa
          akun.
        </p>
      </div>
      <div class="rounded-2xl border bg-card p-5 shadow-sm">
        <ShoppingBag class="mb-3 size-6 text-primary" aria-hidden="true" />
        <h2 class="font-semibold">Simulasi belanja</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Belanja produk pilihan dengan saldo dummy, lalu lihat struknya.
        </p>
      </div>
    </div>

    <div class="flex flex-col gap-3 sm:flex-row">
      <Button v-if="surveyOpen" as-child size="lg" class="min-h-11 sm:flex-1">
        <RouterLink to="/mulai">Mulai</RouterLink>
      </Button>
      <Button v-else as-child size="lg" variant="secondary" class="min-h-11 sm:flex-1">
        <RouterLink to="/ditutup">Survei ditutup</RouterLink>
      </Button>
      <Button as-child size="lg" variant="outline" class="min-h-11 sm:flex-1">
        <RouterLink to="/lanjutkan">Lanjutkan dengan kode</RouterLink>
      </Button>
    </div>

    <p class="text-xs text-muted-foreground">
      Data Anda hanya digunakan untuk keperluan penelitian dan tidak dibagikan ke pihak lain.
    </p>
  </main>
</template>
