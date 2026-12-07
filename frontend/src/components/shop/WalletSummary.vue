<script setup>
import { formatRupiah } from '@survei/shared/money.js';
import { toRef } from 'vue';

import { useCountUp } from '@/composables/useCountUp.js';

const props = defineProps({ cart: { type: Object, required: true } });
const sisa = useCountUp(toRef(() => props.cart.sisaSaldo));
const total = useCountUp(toRef(() => props.cart.totalBelanja));
</script>

<template>
  <div>
    <dl class="grid grid-cols-3 gap-2">
      <div class="rounded-xl border bg-card p-3">
        <dt class="text-xs text-muted-foreground">Saldo awal</dt>
        <dd class="text-sm font-semibold tabular-nums sm:text-base">
          {{ formatRupiah(cart.saldoAwal) }}
        </dd>
      </div>
      <div class="rounded-xl border bg-card p-3">
        <dt class="text-xs text-muted-foreground">Sisa saldo</dt>
        <dd
          class="text-sm font-semibold tabular-nums text-primary sm:text-base"
          data-testid="sisa-saldo"
        >
          {{ formatRupiah(sisa) }}
        </dd>
      </div>
      <div class="rounded-xl border bg-card p-3">
        <dt class="text-xs text-muted-foreground">Total belanja</dt>
        <dd class="text-sm font-semibold tabular-nums sm:text-base" data-testid="total-belanja">
          {{ formatRupiah(total) }}
        </dd>
      </div>
    </dl>
    <!-- Angka animasi tidak dibacakan; pembaca layar menerima nilai akhir sekali. -->
    <p class="sr-only" aria-live="polite">Sisa saldo {{ formatRupiah(cart.sisaSaldo) }}</p>
  </div>
</template>
