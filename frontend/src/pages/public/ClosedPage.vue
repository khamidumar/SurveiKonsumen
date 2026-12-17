<script setup>
import { DoorClosed } from '@lucide/vue';
import { RouterLink } from 'vue-router';

import BrandLogo from '@/components/BrandLogo.vue';
import { Button } from '@/components/ui/button';
</script>

<template>
  <div class="stamp-page flex flex-col justify-center">
    <main class="mx-auto w-full max-w-md px-4 py-12">
      <div class="stamp-paper space-y-6 text-center">
        <BrandLogo show-name class="uppercase" />
        <div class="mx-auto flex size-16 items-center justify-center border-[3px] bg-surface">
          <DoorClosed class="size-8" aria-hidden="true" />
        </div>

        <div class="space-y-2">
          <h1 class="stamp-title">Survei sedang ditutup</h1>
          <p class="text-muted-foreground">
            Pendaftaran responden baru sedang tidak dibuka saat ini. Jika Anda sudah memiliki kode
            lanjut, Anda masih bisa melanjutkan sesi yang sudah berjalan.
          </p>
        </div>

        <div class="flex flex-col gap-3">
          <Button as-child size="lg" variant="outline" class="min-h-11">
            <RouterLink to="/lanjutkan">Lanjutkan dengan kode</RouterLink>
          </Button>
          <Button as-child variant="ghost" class="min-h-11">
            <RouterLink to="/">Kembali ke beranda</RouterLink>
          </Button>
        </div>
      </div>
    </main>
  </div>
</template>
