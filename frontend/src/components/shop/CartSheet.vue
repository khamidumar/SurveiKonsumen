<script setup>
import { useMediaQuery } from '@vueuse/core';
import { formatRupiah } from '@survei/shared/money.js';
import { computed } from 'vue';

import QtyStepper from './QtyStepper.vue';
import ShippingInfo from './ShippingInfo.vue';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

defineProps({
  open: { type: Boolean, required: true },
  cart: { type: Object, required: true },
  syncing: { type: Boolean, default: false },
});
const emit = defineEmits(['update:open', 'change', 'checkout']);

// Mobile: lembar dari bawah; desktop: panel kanan.
const isDesktop = useMediaQuery('(min-width: 640px)');
const side = computed(() => (isDesktop.value ? 'right' : 'bottom'));
</script>

<template>
  <Sheet :open="open" @update:open="emit('update:open', $event)">
    <SheetContent
      :side="side"
      class="flex flex-col gap-0 p-0"
      :class="isDesktop ? 'w-full sm:max-w-md' : 'max-h-[88dvh]'"
    >
      <SheetHeader class="border-b p-4 pr-14 text-left">
        <SheetTitle class="font-extrabold uppercase">Keranjang</SheetTitle>
        <SheetDescription class="sr-only">Daftar produk yang Anda pilih.</SheetDescription>
      </SheetHeader>
      <div class="flex-1 overflow-y-auto p-4">
        <p v-if="cart.items.length === 0" class="text-sm text-muted-foreground">
          Keranjang masih kosong. Tekan Tambah pada produk untuk memasukkannya.
        </p>
        <ul v-else class="space-y-3">
          <li
            v-for="item in cart.items"
            :key="item.productId"
            class="flex gap-3 border-b pb-3 last:border-b-0 last:pb-0"
            :data-cart-kode="item.kode"
          >
            <div class="size-14 shrink-0 overflow-hidden border-2 bg-surface">
              <img
                v-if="item.fotoUrl"
                :src="item.fotoUrl"
                :alt="item.nama"
                loading="lazy"
                class="size-full object-cover"
              />
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-start justify-between gap-2">
                <p class="truncate text-sm font-medium">{{ item.nama }}</p>
                <p class="whitespace-nowrap text-sm font-semibold tabular-nums">
                  {{ formatRupiah(item.subtotal) }}
                </p>
              </div>
              <p class="text-xs tabular-nums text-muted-foreground">
                {{ formatRupiah(item.hargaSatuan) }}
              </p>
              <ShippingInfo :ongkir="item.ongkir" class="mt-0.5" />
              <div class="mt-2 flex items-center gap-2">
                <QtyStepper
                  :qty="item.qty"
                  :max="cart.maxQtyPerProduct"
                  :name="item.nama"
                  @change="emit('change', item, $event)"
                />
                <Button
                  type="button"
                  variant="link"
                  class="ml-auto min-h-11 px-2 text-xs font-bold text-destructive underline"
                  :aria-label="`Hapus ${item.nama}`"
                  @click="emit('change', item, 0)"
                >
                  Hapus
                </Button>
              </div>
            </div>
          </li>
        </ul>
      </div>
      <div class="space-y-2 border-t p-4">
        <div class="flex justify-between text-sm text-muted-foreground">
          <span>Harga barang</span>
          <span class="tabular-nums">{{ formatRupiah(cart.totalBarang) }}</span>
        </div>
        <div class="flex justify-between text-sm text-muted-foreground">
          <span>Ongkir</span>
          <span class="tabular-nums" data-testid="total-ongkir">
            {{ cart.totalOngkir === 0 ? 'Gratis' : formatRupiah(cart.totalOngkir) }}
          </span>
        </div>
        <div class="flex justify-between border-t border-dashed border-input pt-2 text-base">
          <span class="font-bold">Total bayar</span>
          <span class="font-bold tabular-nums">{{ formatRupiah(cart.totalBelanja) }}</span>
        </div>
        <div class="flex justify-between text-sm">
          <span>Sisa saldo</span>
          <span class="font-semibold tabular-nums">{{ formatRupiah(cart.sisaSaldo) }}</span>
        </div>
        <Button
          type="button"
          size="lg"
          class="mt-1 w-full"
          :disabled="cart.items.length === 0 || syncing"
          @click="emit('checkout')"
        >
          Selesaikan pembelian
        </Button>
      </div>
    </SheetContent>
  </Sheet>
</template>
