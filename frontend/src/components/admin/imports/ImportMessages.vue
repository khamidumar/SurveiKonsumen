<script setup>
defineProps({
  error: { type: String, default: null },
  notice: { type: String, default: null },
});
</script>

<template>
  <div
    v-if="error"
    class="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
    role="alert"
  >
    {{ error }}
  </div>
  <div
    v-if="notice"
    class="rounded-xl border border-success/40 bg-success/10 p-3 text-sm text-success"
    role="status"
  >
    {{ notice }}
  </div>
</template>
