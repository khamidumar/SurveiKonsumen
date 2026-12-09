<script setup>
import { formatRupiah } from '@survei/shared/money.js';
import { computed } from 'vue';
import { RouterLink } from 'vue-router';

import {
  commitProductImport,
  previewProductImport,
  PRODUCT_TEMPLATE_URL,
} from '@/api/admin/imports.js';
import ImportMessages from '@/components/admin/imports/ImportMessages.vue';
import ImportPreviewPanel from '@/components/admin/imports/ImportPreviewPanel.vue';
import ImportUploadForm from '@/components/admin/imports/ImportUploadForm.vue';
import { useImportFlow } from '@/composables/useImportFlow.js';

const LINK =
  'inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted';

const { file, fileInputKey, previewing, committing, error, notice, result, runPreview, runCommit } =
  useImportFlow({
    preview: previewProductImport,
    commit: commitProductImport,
    successMessage: (d) =>
      `Impor berhasil! Ditambahkan: ${d.importedCount ?? 0}, Diperbarui: ${d.updatedCount ?? 0}.`,
  });

const stats = computed(() => {
  const s = result.value?.summary;
  if (!s) return [];
  return [
    { label: 'Total Baris', value: s.totalRows },
    { label: 'Baris Valid', value: s.validCount, tone: 'success' },
    { label: 'Baris Error', value: s.errorCount, tone: 'destructive' },
    { label: 'Produk Baru', value: s.newCount },
    { label: 'Produk Update', value: s.updateCount },
  ];
});

const fotoRows = computed(() => {
  const list = result.value?.fotoUrlWarnings ?? [];
  const shown = list
    .slice(0, 8)
    .map((x) => `${x.rowNumber} (${x.kode})`)
    .join(', ');
  return list.length > 8 ? `${shown}, +${list.length - 8} lainnya` : shown;
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold tracking-tight">Impor Massal Produk</h1>
        <p class="max-w-3xl text-sm text-muted-foreground">
          Unggah file Excel (.xlsx) atau CSV untuk menambah atau memperbarui produk secara massal.
        </p>
      </div>
      <div class="flex gap-2">
        <a :href="PRODUCT_TEMPLATE_URL" :class="LINK" download>Unduh Template</a>
        <RouterLink to="/admin/produk" :class="LINK">Kembali ke Produk</RouterLink>
      </div>
    </div>

    <ImportUploadForm
      :key="fileInputKey"
      v-model="file"
      label="Pilih file Excel (.xlsx) / CSV (maks 5 MB)"
      :previewing="previewing"
      @preview="runPreview"
    />

    <ImportMessages :error="error" :notice="notice" />

    <div
      v-if="result?.warnings?.length"
      class="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm text-warning"
      role="status"
    >
      <p class="font-semibold">Peringatan foto_url</p>
      <ul class="mt-1 list-disc space-y-1 pl-5">
        <li v-for="(w, i) in result.warnings" :key="i">{{ w }}</li>
      </ul>
      <p v-if="result.fotoUrlWarnings?.length" class="mt-2 text-xs">
        Baris terdampak: {{ fotoRows }}.
      </p>
    </div>

    <ImportPreviewPanel
      v-if="result?.summary"
      :stats="stats"
      :row-errors="result.rowErrors"
      :can-commit="Boolean(result.importToken)"
      :committing="committing"
      @commit="runCommit"
    >
      <table class="w-full min-w-[700px] font-mono text-xs">
        <thead class="bg-muted/40 text-left">
          <tr>
            <th class="p-2">Kode</th>
            <th class="p-2">Nama</th>
            <th class="p-2">Kategori</th>
            <th class="p-2">Harga Normal</th>
            <th class="p-2">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(s, idx) in result.sampleValid" :key="idx" class="border-t">
            <td class="p-2">{{ s.kode }}</td>
            <td class="p-2 font-sans">
              {{ s.nama }}
              <div v-if="s.warningFotoUrl" class="mt-1 text-[11px] text-warning">
                ⚠ foto_url eksternal (hanya dipakai bila belum ada foto upload)
              </div>
            </td>
            <td class="p-2 font-sans">{{ s.kategori }}</td>
            <td class="p-2">{{ formatRupiah(s.hargaNormal) }}</td>
            <td class="p-2 font-sans">
              <span v-if="s.isUpdate" class="rounded bg-warning/15 px-1.5 py-0.5 text-warning">
                Update
              </span>
              <span v-else class="rounded bg-success/15 px-1.5 py-0.5 text-success">Baru</span>
            </td>
          </tr>
        </tbody>
      </table>
    </ImportPreviewPanel>
  </div>
</template>
