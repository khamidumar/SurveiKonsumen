<script setup>
import { discountPercent } from '@survei/shared/format.js';
import { formatRupiah } from '@survei/shared/money.js';
import { computed } from 'vue';

const props = defineProps({
  product: { type: Object, required: true },
  large: { type: Boolean, default: false },
});
const pct = computed(() => discountPercent(props.product.hargaNormal, props.product.hargaDiskon));
</script>

<template>
  <div class="flex flex-wrap items-baseline gap-1.5">
    <span class="font-bold tabular-nums text-primary" :class="large ? 'text-xl' : 'text-sm'">
      {{ formatRupiah(product.hargaEfektif) }}
    </span>
    <template v-if="product.hargaDiskon !== null">
      <span
        class="tabular-nums text-muted-foreground line-through"
        :class="large ? 'text-sm' : 'text-xs'"
      >
        <span class="sr-only">Harga normal</span>
        {{ formatRupiah(product.hargaNormal) }}
      </span>
      <span
        v-if="pct"
        class="rounded bg-rose-100 px-1.5 py-0.5 text-[11px] font-semibold text-rose-800"
      >
        -{{ pct }}%
      </span>
    </template>
  </div>
</template>
