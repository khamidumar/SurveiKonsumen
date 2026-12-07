<script setup>
defineProps({ title: { type: String, required: true } });
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-2xl font-bold tracking-tight">{{ title }}</h1>
    <p class="text-sm text-muted-foreground">Halaman ini dibangun pada milestone berikutnya.</p>
  </div>
</template>
