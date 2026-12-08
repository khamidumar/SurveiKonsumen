<script setup>
/** Daftar label → nilai (dl) untuk kartu detail responden. */
defineProps({ rows: { type: Array, required: true } });
</script>

<template>
  <dl class="space-y-2 text-sm">
    <div v-for="[label, value] in rows" :key="label" class="flex justify-between gap-3">
      <dt class="text-muted-foreground">{{ label }}</dt>
      <dd class="text-right">{{ value }}</dd>
    </div>
  </dl>
</template>
