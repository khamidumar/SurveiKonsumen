<script setup>
import { formatRupiah } from '@survei/shared/money.js';

defineProps({
  product: { type: Object, required: true },
});
</script>

<template>
  <div class="space-y-1">
    <div class="flex flex-wrap items-baseline gap-x-1.5">
      <span class="font-medium">{{
        formatRupiah(product.hargaDiskon ?? product.hargaNormal)
      }}</span>
      <span v-if="product.hargaDiskon" class="text-xs text-muted-foreground line-through">
        {{ formatRupiah(product.hargaNormal) }}
      </span>
      <span
        v-if="product.discountPercent"
        class="rounded bg-destructive/15 px-1.5 py-0.5 text-[11px] text-destructive"
      >
        -{{ product.discountPercent }}%
      </span>
    </div>
    <p v-if="product.ongkir === 0" class="text-xs font-medium text-success">Gratis ongkir</p>
    <p v-else class="text-xs text-muted-foreground">Ongkir {{ formatRupiah(product.ongkir) }}</p>
  </div>
</template>
