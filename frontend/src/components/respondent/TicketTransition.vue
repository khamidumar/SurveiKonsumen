<script setup>
import { Check } from '@lucide/vue';
import { onBeforeUnmount, onMounted } from 'vue';

import { useTicketTransition } from '@/composables/useTicketTransition.js';

/**
 * Karcis "Data diri lengkap" yang digunting lalu sobek, membuka halaman Petunjuk di baliknya.
 * Ketuk atau Escape untuk melewati.
 */
const { phase, skip } = useTicketTransition();

const onKey = (event) => {
  if (event.key === 'Escape' && phase.value) skip();
};
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <button
    v-if="phase"
    type="button"
    class="ticket-layer"
    :class="phase === 'tear' && 'is-tearing'"
    data-testid="ticket-transition"
    aria-label="Data tersimpan. Ketuk untuk lanjut"
    @click="skip"
  >
    <span class="ticket-backdrop" aria-hidden="true" />
    <span class="ticket" aria-hidden="true">
      <span class="ticket-half ticket-top">
        <span class="ticket-title">Data diri<br />lengkap</span>
      </span>
      <span class="ticket-cut" />
      <span class="ticket-half ticket-bottom">
        <span class="flex items-center gap-1.5 text-[0.9375rem] font-extrabold text-emerald-800">
          <Check class="size-4" :stroke-width="3" />
          Data tersimpan
        </span>
        <span class="ticket-bars" />
      </span>
    </span>
  </button>
  <span class="sr-only" role="status">{{ phase ? 'Data tersimpan' : '' }}</span>
</template>
