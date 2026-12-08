<script setup>
import { Button } from '@/components/ui/button';
import ScrollRegion from '@/components/common/ScrollRegion.vue';

defineProps({
  /** [{ label, value, tone? }] */
  stats: { type: Array, required: true },
  gridClass: { type: String, default: 'sm:grid-cols-5' },
  rowErrors: { type: Array, default: () => [] },
  canCommit: { type: Boolean, default: false },
  committing: { type: Boolean, default: false },
});
const emit = defineEmits(['commit']);

const TONE = { success: 'text-success', destructive: 'text-destructive' };
</script>

<template>
  <div class="space-y-6 rounded-2xl border bg-card p-5 shadow-sm">
    <h2 class="text-lg font-semibold">Ringkasan Pratinjau</h2>
    <div class="grid gap-3 text-sm" :class="gridClass">
      <div v-for="s in stats" :key="s.label" class="rounded-xl border p-3">
        <div class="text-muted-foreground">{{ s.label }}</div>
        <div class="text-xl font-bold" :class="TONE[s.tone]">{{ s.value }}</div>
      </div>
    </div>

    <div v-if="rowErrors.length > 0" class="space-y-2">
      <h3 class="font-semibold text-destructive">Error per Baris ({{ rowErrors.length }})</h3>
      <div
        class="max-h-60 space-y-1 overflow-y-auto rounded-lg border bg-muted/30 p-3 font-mono text-xs"
      >
        <div v-for="(re, idx) in rowErrors" :key="idx">
          Baris {{ re.rowNumber }} {{ re.kode ? `(kode: ${re.kode})` : '' }}:
          {{ re.messages.join(' | ') }}
        </div>
      </div>
    </div>

    <div class="space-y-2">
      <h3 class="font-semibold">Pratinjau Data Valid (10 baris pertama)</h3>
      <ScrollRegion label="Pratinjau data valid" class="rounded-lg border">
        <slot />
      </ScrollRegion>
    </div>

    <div v-if="canCommit" class="flex flex-wrap gap-3 pt-2">
      <Button
        :disabled="committing"
        class="min-h-11 bg-success text-success-foreground hover:bg-success/90"
        @click="emit('commit', 'validOnly')"
      >
        {{ committing ? 'Menyimpan...' : 'Simpan Semua Baris Valid' }}
      </Button>
      <Button
        variant="outline"
        :disabled="committing || rowErrors.length > 0"
        class="min-h-11"
        @click="emit('commit', 'all')"
      >
        Simpan (Batalkan jika ada error)
      </Button>
    </div>
  </div>
</template>
