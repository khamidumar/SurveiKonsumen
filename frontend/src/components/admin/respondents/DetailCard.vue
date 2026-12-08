<script setup>
defineProps({ title: { type: String, required: true } });
</script>

<template>
  <section class="min-w-0 rounded-2xl border bg-card p-4 shadow-sm">
    <h2 class="text-base font-semibold">{{ title }}</h2>
    <div class="mt-3"><slot /></div>
  </section>
</template>
