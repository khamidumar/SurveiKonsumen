<script setup>
import BrandLogo from '@/components/BrandLogo.vue';

/** Bingkai halaman admin tanpa sesi (login, lupa password, reset password). */
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
});
</script>

<template>
  <div class="flex min-h-dvh flex-col items-center justify-center overflow-x-hidden px-4 py-10">
    <div class="w-full max-w-sm">
      <BrandLogo show-name class="mb-6 text-base" />
      <div class="space-y-6 rounded-xl border bg-card p-6">
        <div class="space-y-1.5">
          <h1>{{ title }}</h1>
          <p v-if="description" class="text-sm text-muted-foreground">{{ description }}</p>
        </div>
        <slot />
      </div>
    </div>
  </div>
</template>
