<script setup>
import {
  commitQuestionImageImport,
  previewQuestionImageImport,
  questionImagePreviewUrl,
} from '@/api/admin/imports.js';
import BulkImageImport from '@/components/admin/imports/BulkImageImport.vue';

const STATUS = { matched: 'matched', no_match: 'missing', invalid: 'invalid' };

const adapter = {
  preview: previewQuestionImageImport,
  commit: commitQuestionImageImport,
  previewUrl: questionImagePreviewUrl,
  toItem: (i) => ({ ...i, status: STATUS[i.status] ?? i.status, matchedKode: i.matchedCode }),
  stats: (s) => [
    { label: 'Total file', value: s.total },
    { label: 'Cocok', value: s.matched, tone: 'text-success' },
    { label: 'Kode tidak ada', value: s.noMatch, tone: 'text-warning' },
    { label: 'Gagal validasi', value: s.invalid, tone: 'text-destructive' },
    { label: 'Sudah bergambar', value: s.alreadyHasImage },
  ],
  commitNotice: (d) => {
    const parts = [
      `Disimpan: ${d.savedCount}`,
      `ditimpa: ${d.overwrittenCount}`,
      `dilewati (sudah bergambar): ${d.skippedExisting}`,
    ];
    if (d.versionedCount > 0) parts.push(`versi baru (soal berjawaban): ${d.versionedCount}`);
    return `Berhasil. ${parts.join(', ')}.`;
  },
};

const text = {
  title: 'Unggah Gambar Soal Massal',
  codeName: 'kode soal',
  backTo: '/admin/soal',
  backLabel: 'Kembali ke Soal',
  fileLabel: 'Pilih gambar (jpg/png/webp, maks 100 file, 2 MB/file)',
  noFiles: 'Pilih minimal 1 file gambar.',
  exampleIntro: 'Nama file (tanpa ekstensi) = kode soal, huruf besar/kecil sama saja. Contoh:',
  exampleFile: 'V03_1.jpg',
  exampleCode: 'V03_1',
  existingBadge: 'Sudah bergambar',
  missingHeading: 'Kode soal tidak ditemukan',
  overwriteLabel: 'Timpa gambar yang sudah ada (default: mati)',
  commitLabel: 'Konfirmasi & Simpan Gambar',
  commitHint:
    'Soal yang sudah berjawaban mendapat versi baru; jawaban lama tetap memakai versi sebelumnya.',
};
</script>

<template>
  <BulkImageImport :adapter="adapter" :text="text" />
</template>
