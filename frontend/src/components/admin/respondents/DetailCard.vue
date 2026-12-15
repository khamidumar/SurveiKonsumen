<script setup>
import { ChevronDown } from '@lucide/vue';
import { ref, useId } from 'vue';

const props = defineProps({
  title: { type: String, required: true },
  /** Kartu bisa dibuka-tutup dan mulai tertutup. */
  collapsible: { type: Boolean, default: false },
  summary: { type: String, default: '' },
});

const open = ref(!props.collapsible);
const bodyId = useId();
</script>

<template>
  <section class="min-w-0 rounded-xl border bg-card px-4" :class="collapsible ? 'py-2' : 'py-4'">
    <h2 class="text-base font-semibold">
      <button
        v-if="collapsible"
        type="button"
        class="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg text-left"
        :aria-expanded="open"
        :aria-controls="bodyId"
        @click="open = !open"
      >
        <span class="min-w-0">
          {{ title }}
          <span v-if="summary" class="block text-sm font-normal text-muted-foreground">
            {{ summary }}
          </span>
        </span>
        <span class="flex shrink-0 items-center gap-1.5 text-sm text-primary">
          {{ open ? 'Tutup' : 'Lihat' }}
          <ChevronDown
            class="size-4 transition-transform motion-reduce:transition-none"
            :class="open && 'rotate-180'"
            aria-hidden="true"
          />
        </span>
      </button>
      <template v-else>{{ title }}</template>
    </h2>
    <div v-show="open" :id="bodyId" :class="collapsible ? 'py-2' : 'mt-3'"><slot /></div>
  </section>
</template>
