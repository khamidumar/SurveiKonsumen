<script setup>
import { commitPhotoImport, photoPreviewUrl, previewPhotoImport } from '@/api/admin/imports.js';
import BulkImageImport from '@/components/admin/imports/BulkImageImport.vue';

const STATUS = { matched: 'matched', no_product: 'missing', invalid: 'invalid' };

const adapter = {
  preview: previewPhotoImport,
  commit: commitPhotoImport,
  previewUrl: photoPreviewUrl,
  toItem: (i) => ({
    ...i,
    status: STATUS[i.status] ?? i.status,
    matchedLabel: i.matchedProductName,
    hasExisting: i.hasExistingPhoto,
  }),
  stats: (s) => [
    { label: 'Total file', value: s.total },
    { label: 'Cocok', value: s.matched, tone: 'text-success' },
    { label: 'Kode tidak ada', value: s.noProduct, tone: 'text-warning' },
    { label: 'Gagal validasi', value: s.invalid, tone: 'text-destructive' },
    { label: 'Sudah punya foto', value: s.alreadyHasPhoto },
  ],
  commitNotice: (d) =>
    d.message ??
    `Berhasil. Disimpan: ${d.savedCount ?? 0}, ditimpa: ${d.overwrittenCount ?? 0}, dilewati (sudah ada foto): ${d.skippedExisting ?? 0}.`,
};

const text = {
  title: 'Unggah Foto Produk Massal',
  codeName: 'kode_produk',
  backTo: '/admin/produk',
  backLabel: 'Kembali ke Produk',
  fileLabel: 'Pilih foto (jpg/png/webp, maks 100 file, 2 MB/file)',
  noFiles: 'Pilih minimal 1 file foto.',
  exampleIntro: 'Nama file (tanpa ekstensi) = kode produk. Contoh:',
  exampleFile: 'PRD-001.jpg',
  exampleCode: 'PRD-001',
  existingBadge: 'Sudah punya foto',
  missingHeading: 'Kode produk tidak ditemukan',
  overwriteLabel: 'Timpa foto yang sudah ada (default: mati)',
  commitLabel: 'Konfirmasi & Simpan Foto',
  commitHint: 'Hanya foto yang cocok yang akan ditautkan ke produk.',
};
</script>

<template>
  <BulkImageImport :adapter="adapter" :text="text" />
</template>
