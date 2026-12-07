<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
});
</script>

<template>
  <div class="rounded-2xl border bg-card p-5 shadow-sm">
    <p class="text-sm text-muted-foreground">{{ label }}</p>
    <p class="mt-2 text-3xl font-bold">{{ value }}</p>
  </div>
</template>
