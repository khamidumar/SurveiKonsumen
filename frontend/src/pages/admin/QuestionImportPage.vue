<script setup>
import { computed } from 'vue';
import { RouterLink } from 'vue-router';

import {
  commitQuestionImport,
  previewQuestionImport,
  QUESTION_TEMPLATE_URL,
} from '@/api/admin/imports.js';
import ImportMessages from '@/components/admin/imports/ImportMessages.vue';
import ImportPreviewPanel from '@/components/admin/imports/ImportPreviewPanel.vue';
import ImportUploadForm from '@/components/admin/imports/ImportUploadForm.vue';
import { useImportFlow } from '@/composables/useImportFlow.js';

const LINK =
  'inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted';

const { file, fileInputKey, previewing, committing, error, notice, result, runPreview, runCommit } =
  useImportFlow({
    preview: previewQuestionImport,
    commit: commitQuestionImport,
    successMessage: (d) =>
      `Impor soal berhasil! Baru: ${d.createdCount ?? 0}, Diperbarui: ${d.updatedCount ?? 0}, Versi baru: ${d.versionedCount ?? 0}.`,
  });

const stats = computed(() => {
  const s = result.value?.summary;
  if (!s) return [];
  return [
    { label: 'Total Baris', value: s.totalRows },
    { label: 'Valid', value: s.validCount, tone: 'success' },
    { label: 'Error', value: s.errorCount, tone: 'destructive' },
    { label: 'Baru', value: s.newCount },
    { label: 'Update', value: s.updateCount },
    { label: 'Versi Baru', value: s.versionBumpCount },
  ];
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold tracking-tight">Impor Soal (Excel/CSV)</h1>
        <p class="max-w-3xl text-sm text-muted-foreground">
          Pratinjau dulu, lalu konfirmasi. Soal yang tidak ada di file tidak dihapus.
        </p>
      </div>
      <div class="flex gap-2">
        <a :href="QUESTION_TEMPLATE_URL" :class="LINK" download>Unduh Template</a>
        <RouterLink to="/admin/soal" :class="LINK">Kembali ke Soal</RouterLink>
      </div>
    </div>

    <ImportUploadForm
      :key="fileInputKey"
      v-model="file"
      label="Pilih file (.xlsx / .csv, maks 5 MB, 500 baris)"
      :previewing="previewing"
      @preview="runPreview"
    />

    <ImportMessages :error="error" :notice="notice" />

    <div
      v-if="result?.warnings?.length"
      class="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm text-warning"
      role="status"
    >
      <ul class="list-disc pl-5">
        <li v-for="(w, i) in result.warnings" :key="i">{{ w }}</li>
      </ul>
    </div>

    <ImportPreviewPanel
      v-if="result?.summary"
      :stats="stats"
      grid-class="sm:grid-cols-3 lg:grid-cols-6"
      :row-errors="result.rowErrors"
      :can-commit="Boolean(result.importToken)"
      :committing="committing"
      @commit="runCommit"
    >
      <table class="w-full min-w-[700px] text-xs">
        <thead class="bg-muted/40 text-left">
          <tr>
            <th class="p-2">Kode</th>
            <th class="p-2">Teks</th>
            <th class="p-2">Aksi</th>
            <th class="p-2">Attention</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(s, idx) in result.sampleValid" :key="idx" class="border-t">
            <td class="p-2 font-mono">{{ s.kode }}</td>
            <td class="p-2">{{ s.text }}</td>
            <td class="p-2">
              <span
                v-if="s.action === 'new'"
                class="rounded bg-success/15 px-1.5 py-0.5 text-success"
              >
                Baru
              </span>
              <span
                v-else-if="s.action === 'version_bump'"
                class="rounded bg-warning/15 px-1.5 py-0.5 text-warning"
              >
                Versi baru
              </span>
              <span v-else class="rounded bg-info/15 px-1.5 py-0.5 text-info">Update</span>
            </td>
            <td class="p-2">{{ s.isAttentionCheck ? 'Ya' : '-' }}</td>
          </tr>
        </tbody>
      </table>
    </ImportPreviewPanel>
  </div>
</template>
