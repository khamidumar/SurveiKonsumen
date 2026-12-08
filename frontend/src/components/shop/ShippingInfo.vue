<script setup>
import { Truck } from '@lucide/vue';
import { formatOngkir } from '@survei/shared/format.js';
import { computed } from 'vue';

/**
 * Keterangan ongkir produk: "Gratis ongkir" (hijau, seperti label marketplace) atau
 * "Ongkir Rp 12.000". Selalu tampil agar tidak ada produk tanpa keterangan ongkir.
 * Ikon truk = pengiriman (relevan dengan isi, bukan dekorasi).
 */
const props = defineProps({
  ongkir: { type: Number, required: true },
  large: { type: Boolean, default: false },
});
const free = computed(() => props.ongkir === 0);
</script>

<template>
  <p
    class="flex items-center gap-1 tabular-nums"
    :class="[
      large ? 'text-sm' : 'text-xs',
      free ? 'font-semibold text-emerald-700' : 'text-muted-foreground',
    ]"
    :data-ongkir="ongkir"
  >
    <Truck :class="large ? 'size-4' : 'size-3.5'" class="shrink-0" aria-hidden="true" />
    {{ formatOngkir(ongkir) }}
  </p>
</template>
