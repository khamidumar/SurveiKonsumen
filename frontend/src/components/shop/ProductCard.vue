<script setup>
import { formatTerjual } from '@survei/shared/format.js';

import ProductPrice from './ProductPrice.vue';
import ShippingInfo from './ShippingInfo.vue';
import StarRating from './StarRating.vue';
import { Button } from '@/components/ui/button';

defineProps({
  product: { type: Object, required: true },
  qty: { type: Number, default: 0 },
  maxQty: { type: Number, required: true },
});
const emit = defineEmits(['open', 'add']);
</script>

<template>
  <article
    class="flex flex-col overflow-hidden rounded-lg border bg-card"
    :data-product-kode="product.kode"
  >
    <button
      type="button"
      class="block aspect-square w-full border-b bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      :aria-label="`Lihat detail ${product.nama}`"
      @click="emit('open')"
    >
      <img
        v-if="product.fotoUrl"
        :src="product.fotoUrl"
        :alt="product.nama"
        width="400"
        height="400"
        loading="lazy"
        class="size-full object-cover"
      />
      <span
        v-else
        class="flex size-full items-center justify-center p-4 text-center text-xs text-muted-foreground"
      >
        {{ product.kategori }}
      </span>
    </button>
    <div class="flex flex-1 flex-col gap-1 p-2.5 md:px-3.5 md:py-3">
      <button
        type="button"
        class="line-clamp-2 min-h-[2.6em] text-left text-sm font-medium leading-[1.3] hover:underline"
        @click="emit('open')"
      >
        {{ product.nama }}
      </button>
      <ProductPrice :product="product" />
      <ShippingInfo :ongkir="product.ongkir" />
      <div class="flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
        <StarRating :rating="product.rating" />
        <span class="whitespace-nowrap">
          <span aria-hidden="true">· </span>{{ formatTerjual(product.jumlahTerjual) }}
        </span>
      </div>
      <div class="mt-auto pt-2">
        <Button
          type="button"
          :variant="qty > 0 ? 'outline' : 'default'"
          :class="['w-full px-2', qty > 0 && 'border-primary text-primary']"
          :disabled="qty >= maxQty"
          @click="emit('add')"
        >
          {{ qty > 0 ? `Tambah lagi (${qty})` : 'Tambah' }}
          <span class="sr-only">{{ product.nama }} ke keranjang</span>
        </Button>
      </div>
    </div>
  </article>
</template>
