<script setup>
defineProps({ message: { type: String, required: true } });
</script>

<template>
  <div class="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
    {{ message }}
  </div>
</template>
