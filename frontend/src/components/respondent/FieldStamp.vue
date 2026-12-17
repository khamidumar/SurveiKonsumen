<script setup>
/** Cap "SAH" di pucuk kolom data diri yang sudah terisi benar. Dekoratif. */
defineProps({ show: { type: Boolean, required: true } });
</script>

<template>
  <Transition
    enter-active-class="transition duration-300 ease-in motion-reduce:transition-none"
    enter-from-class="scale-[2.5] opacity-0"
  >
    <span
      v-if="show"
      class="stamp-mark pointer-events-none absolute -top-3 right-3 z-10 text-[13px] !tracking-[0.2em]"
      aria-hidden="true"
      data-testid="field-stamp"
    >
      Sah
    </span>
  </Transition>
</template>
