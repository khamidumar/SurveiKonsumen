<script setup>
import { Button } from '@/components/ui/button';

const file = defineModel({ type: Object, default: null });
defineProps({
  label: { type: String, required: true },
  previewing: { type: Boolean, default: false },
});
const emit = defineEmits(['preview']);
</script>

<template>
  <div class="rounded-2xl border bg-card p-5 shadow-sm">
    <form class="space-y-4" @submit.prevent="emit('preview')">
      <label class="block space-y-1 text-sm">
        <span class="font-medium">{{ label }}</span>
        <input
          type="file"
          accept=".xlsx,.csv"
          class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
          @change="file = $event.target.files?.[0] ?? null"
        />
      </label>
      <Button type="submit" :disabled="previewing || !file" class="min-h-11">
        {{ previewing ? 'Memproses Pratinjau...' : 'Unggah & Pratinjau' }}
      </Button>
    </form>
  </div>
</template>
