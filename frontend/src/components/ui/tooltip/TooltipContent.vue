<script setup>
import { reactiveOmit } from '@vueuse/core';
import { TooltipContent, TooltipPortal, useForwardPropsEmits } from 'reka-ui';

import { cn } from '@/lib/utils';

const props = defineProps({
  forceMount: { type: Boolean, required: false },
  ariaLabel: { type: String, required: false },
  asChild: { type: Boolean, required: false },
  as: { type: [String, Object, Function], required: false },
  side: { type: String, required: false },
  sideOffset: { type: Number, required: false, default: 8 },
  align: { type: String, required: false },
  // Portal ke elemen di dalam layout admin supaya token tema (data-theme) tetap berlaku.
  to: { type: [String, Object], required: false },
  class: { type: [Boolean, null, String, Object, Array], required: false, skipCheck: true },
});
const emits = defineEmits(['escapeKeyDown', 'pointerDownOutside']);
const delegatedProps = reactiveOmit(props, 'class', 'to');
const forwarded = useForwardPropsEmits(delegatedProps, emits);
</script>

<template>
  <TooltipPortal :to="props.to">
    <TooltipContent
      v-bind="forwarded"
      :class="
        cn(
          'z-50 rounded-md border bg-popover px-3 py-1.5 text-sm font-medium text-popover-foreground shadow-md admin:border-transparent admin:shadow-nm-sm',
          props.class,
        )
      "
    >
      <slot />
    </TooltipContent>
  </TooltipPortal>
</template>
