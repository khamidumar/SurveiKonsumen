<script setup>
import { reactiveOmit } from '@vueuse/core';
import { PopoverContent, PopoverPortal, useForwardPropsEmits } from 'reka-ui';

import { cn } from '@/lib/utils';

const props = defineProps({
  forceMount: { type: Boolean, required: false },
  side: { type: String, required: false },
  sideOffset: { type: Number, required: false, default: 8 },
  align: { type: String, required: false, default: 'end' },
  asChild: { type: Boolean, required: false },
  as: { type: [String, Object, Function], required: false },
  // Portal ke elemen di dalam layout admin supaya token tema (data-theme) tetap berlaku.
  to: { type: [String, Object], required: false },
  class: { type: [Boolean, null, String, Object, Array], required: false, skipCheck: true },
});
const emits = defineEmits([
  'escapeKeyDown',
  'pointerDownOutside',
  'focusOutside',
  'interactOutside',
]);
const delegatedProps = reactiveOmit(props, 'class', 'to');
const forwarded = useForwardPropsEmits(delegatedProps, emits);
</script>

<template>
  <PopoverPortal :to="props.to">
    <PopoverContent
      v-bind="forwarded"
      :class="
        cn(
          'z-50 w-72 max-w-[calc(100vw-2rem)] rounded-md border bg-popover p-0 text-popover-foreground shadow-md outline-none admin:rounded-2xl admin:border-transparent admin:shadow-nm',
          props.class,
        )
      "
    >
      <slot />
    </PopoverContent>
  </PopoverPortal>
</template>
