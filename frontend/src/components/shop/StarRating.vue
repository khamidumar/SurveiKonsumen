<script setup>
import { computed } from 'vue';

import { starText } from '@/lib/cart-state.js';

const props = defineProps({ rating: { type: Number, required: true } });
const label = computed(() => `Rating ${props.rating.toFixed(1).replace('.', ',')} dari 5`);
</script>

<template>
  <div class="flex items-center gap-1 text-xs" :aria-label="label" role="img">
    <span class="text-amber-700" aria-hidden="true">{{ starText(rating) }}</span>
    <span class="text-muted-foreground" aria-hidden="true">{{
      rating.toFixed(1).replace('.', ',')
    }}</span>
  </div>
</template>
