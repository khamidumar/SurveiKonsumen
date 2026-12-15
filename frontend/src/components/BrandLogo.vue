<script setup>
/**
 * Logo aplikasi. Dengan `showName`, tulisan "Survei Konsumen" ikut tampil di sebelahnya dan
 * gambar menjadi dekoratif; tanpa itu gambar membawa nama aksesibelnya sendiri.
 */
defineProps({
  showName: { type: Boolean, default: false },
  /** Kelas ukuran gambar (Tailwind); skala px agar tidak ikut skala root admin. */
  imgClass: { type: String, default: 'size-8' },
});
</script>

<template>
  <span class="inline-flex items-center gap-2.5 font-bold tracking-tight">
    <img
      src="/logo.png"
      width="159"
      height="159"
      :alt="showName ? '' : 'Survei Konsumen'"
      :class="['shrink-0', imgClass]"
    />
    <span v-if="showName" class="truncate">Survei Konsumen</span>
  </span>
</template>
