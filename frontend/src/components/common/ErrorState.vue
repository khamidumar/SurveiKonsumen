<script setup>
import { Button } from '@/components/ui/button';

defineProps({
  title: { type: String, default: '' },
  message: { type: String, default: 'Data tidak tersedia.' },
  retryLabel: { type: String, default: 'Coba lagi' },
});
const emit = defineEmits(['retry']);
</script>

<template>
  <div class="space-y-4" role="alert">
    <p v-if="title" class="font-semibold">{{ title }}</p>
    <p class="text-destructive">{{ message }}</p>
    <Button variant="outline" @click="emit('retry')">{{ retryLabel }}</Button>
  </div>
</template>
