<script setup>
import { ref } from 'vue';

defineProps({
  src: { type: String, required: true },
  alt: { type: String, required: true },
});

const failed = ref(false);
</script>

<template>
  <!-- Rasio dikunci agar halaman tidak melompat saat gambar dimuat; contain = stimulus utuh. -->
  <figure class="mt-3 aspect-[4/3] w-full max-w-lg overflow-hidden rounded-xl border bg-muted">
    <img
      v-if="!failed"
      :src="src"
      :alt="alt"
      loading="lazy"
      decoding="async"
      class="h-full w-full object-contain"
      @error="failed = true"
    />
    <figcaption
      v-else
      class="flex h-full items-center justify-center p-4 text-center text-sm text-muted-foreground"
      role="status"
    >
      Gambar tidak dapat dimuat. Muat ulang halaman, atau jawab berdasarkan teks soal.
    </figcaption>
  </figure>
</template>
