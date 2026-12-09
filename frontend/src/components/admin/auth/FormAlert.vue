<script setup>
/** Pesan di atas form: `error` (merah, role=alert) atau `success` (hijau, role=status). */
defineProps({
  tone: { type: String, default: 'error' },
});
</script>

<template>
  <div
    v-if="tone === 'error'"
    class="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
    role="alert"
  >
    <slot />
  </div>
  <div
    v-else
    class="rounded-md border border-success/30 bg-success/10 p-3 text-sm text-success"
    role="status"
  >
    <slot />
  </div>
</template>
