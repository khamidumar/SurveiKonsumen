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
    class="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm"
    :data-product-kode="product.kode"
  >
    <button
      type="button"
      class="block aspect-square w-full bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      :aria-label="`Lihat detail ${product.nama}`"
      @click="emit('open')"
    >
      <img
        v-if="product.fotoUrl"
        :src="product.fotoUrl"
        :alt="product.nama"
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
    <div class="flex flex-1 flex-col gap-1.5 p-3">
      <p class="text-xs text-muted-foreground">{{ product.kategori }}</p>
      <button
        type="button"
        class="line-clamp-2 min-h-10 text-left text-sm font-semibold leading-snug hover:underline"
        @click="emit('open')"
      >
        {{ product.nama }}
      </button>
      <div class="mt-auto space-y-1">
        <ProductPrice :product="product" />
        <ShippingInfo :ongkir="product.ongkir" />
        <StarRating :rating="product.rating" />
        <p class="text-xs text-muted-foreground">{{ formatTerjual(product.jumlahTerjual) }}</p>
      </div>
      <Button
        type="button"
        class="mt-2 min-h-11 w-full"
        :disabled="qty >= maxQty"
        @click="emit('add')"
      >
        {{ qty > 0 ? `+ Keranjang (${qty})` : '+ Keranjang' }}
        <span class="sr-only">{{ product.nama }}</span>
      </Button>
    </div>
  </article>
</template>
