<script setup>
import { formatTerjual } from '@survei/shared/format.js';

import ProductPrice from './ProductPrice.vue';
import ShippingInfo from './ShippingInfo.vue';
import QtyStepper from './QtyStepper.vue';
import StarRating from './StarRating.vue';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

defineProps({
  product: { type: Object, default: null },
  qty: { type: Number, default: 0 },
  maxQty: { type: Number, required: true },
});
const emit = defineEmits(['close', 'change']);

function onOpenChange(open) {
  if (!open) emit('close');
}
</script>

<template>
  <Dialog :open="product !== null" @update:open="onOpenChange">
    <DialogContent
      v-if="product"
      class="max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto"
    >
      <DialogHeader class="pr-10 text-left">
        <DialogDescription>{{ product.kategori }}</DialogDescription>
        <DialogTitle class="text-lg uppercase [overflow-wrap:anywhere]">{{
          product.nama
        }}</DialogTitle>
      </DialogHeader>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="aspect-square overflow-hidden border-[3px] bg-surface">
          <img
            v-if="product.fotoUrl"
            :src="product.fotoUrl"
            :alt="product.nama"
            class="size-full object-cover"
          />
          <span
            v-else
            class="flex size-full items-center justify-center text-sm text-muted-foreground"
          >
            {{ product.kategori }}
          </span>
        </div>
        <div class="space-y-3">
          <ProductPrice :product="product" large />
          <ShippingInfo :ongkir="product.ongkir" large />
          <StarRating :rating="product.rating" />
          <p class="text-sm text-muted-foreground">{{ formatTerjual(product.jumlahTerjual) }}</p>
          <p v-if="product.deskripsi" class="whitespace-pre-line text-sm">
            {{ product.deskripsi }}
          </p>
          <div class="space-y-2 pt-2">
            <p class="text-sm font-medium">Jumlah</p>
            <QtyStepper
              :qty="qty"
              :max="maxQty"
              :name="product.nama"
              @change="emit('change', $event)"
            />
          </div>
          <Button
            type="button"
            class="min-h-11 w-full"
            :disabled="qty >= maxQty"
            @click="emit('change', qty + 1)"
          >
            + Keranjang
          </Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
