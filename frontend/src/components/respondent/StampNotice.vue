<script setup>
import BrandLogo from '@/components/BrandLogo.vue';

defineProps({
  mark: { type: String, required: true },
  title: { type: String, required: true },
});
</script>

<template>
  <div class="stamp-page flex flex-col justify-center">
    <main class="mx-auto w-full max-w-md px-4 py-12">
      <div class="stamp-paper space-y-5" role="alert">
        <BrandLogo show-name class="uppercase" />
        <span class="stamp-mark -rotate-3 text-2xl" aria-hidden="true">{{ mark }}</span>
        <div class="space-y-2">
          <h1 class="stamp-title">{{ title }}</h1>
          <p class="text-muted-foreground"><slot /></p>
        </div>
        <div class="flex flex-col gap-3 sm:flex-row"><slot name="actions" /></div>
      </div>
    </main>
  </div>
</template>
