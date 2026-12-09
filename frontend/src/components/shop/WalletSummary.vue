<script setup>
import { formatRupiah } from '@survei/shared/money.js';
import { computed, toRef } from 'vue';

import { useCountUp } from '@/composables/useCountUp.js';

/**
 * Sisa saldo sebagai angka utama, meter = bagian saldo yang sudah terpakai (total bayar).
 * Slot `action` untuk tombol keranjang di kanan angka.
 */
const props = defineProps({ cart: { type: Object, required: true } });
const sisa = useCountUp(toRef(() => props.cart.sisaSaldo));
const total = useCountUp(toRef(() => props.cart.totalBelanja));
const usedPct = computed(() =>
  props.cart.saldoAwal > 0
    ? Math.min(100, Math.round((props.cart.totalBelanja / props.cart.saldoAwal) * 100))
    : 0,
);
</script>

<template>
  <div class="grid grid-cols-[1fr_auto] items-end gap-x-4 gap-y-1">
    <div class="min-w-0">
      <p class="text-xs text-muted-foreground">Sisa saldo dummy</p>
      <p
        class="text-[1.375rem] font-bold tabular-nums leading-tight tracking-tight sm:text-[1.625rem]"
        data-testid="sisa-saldo"
      >
        {{ formatRupiah(sisa) }}
      </p>
    </div>
    <slot name="action" />
    <div class="col-span-2 mt-1 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
      <div
        class="h-full rounded-full bg-foreground transition-[width] duration-300 motion-reduce:transition-none"
        :style="{ width: `${usedPct}%` }"
      />
    </div>
    <div class="col-span-2 flex justify-between gap-2 text-xs tabular-nums text-muted-foreground">
      <span>
        Terpakai <span data-testid="total-belanja">{{ formatRupiah(total) }}</span>
      </span>
      <span>dari {{ formatRupiah(cart.saldoAwal) }}</span>
    </div>
    <!-- Angka animasi tidak dibacakan; pembaca layar menerima nilai akhir sekali. -->
    <p class="sr-only" aria-live="polite">Sisa saldo {{ formatRupiah(cart.sisaSaldo) }}</p>
  </div>
</template>
