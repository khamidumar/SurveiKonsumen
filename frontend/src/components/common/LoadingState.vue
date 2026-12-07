<script setup>
defineProps({ label: { type: String, default: 'Memuat...' } });
</script>

<template>
  <p class="text-muted-foreground" role="status" aria-live="polite">{{ label }}</p>
</template>
