<script setup>
/**
 * Wadah tabel yang bisa digeser ke samping. Bisa difokus (WCAG 2.1.1, axe
 * `scrollable-region-focusable`) agar pengguna keyboard bisa menggulir dengan panah; cincin
 * fokus datang dari aturan `:focus-visible` global.
 */
defineProps({ label: { type: String, required: true } });
</script>

<template>
  <div role="region" :aria-label="label" tabindex="0" class="overflow-x-auto">
    <slot />
  </div>
</template>
