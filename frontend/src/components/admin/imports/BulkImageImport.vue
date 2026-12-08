<script setup>
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';

import ImportMessages from '@/components/admin/imports/ImportMessages.vue';
import { Button } from '@/components/ui/button';

/**
 * Unggah gambar massal (nama file = kode), dipakai foto produk & gambar soal.
 * `adapter` menyeragamkan respons API: `preview(files)`, `commit(token, overwrite)`,
 * `previewUrl(token, name)`, `toItem(item)` → `{ status: matched|missing|invalid, kode,
 * matchedKode, matchedLabel, hasExisting, ... }`, `stats(summary)`, `commitNotice(result)`.
 * `text` berisi semua teks yang berbeda antarhalaman.
 */
const props = defineProps({
  adapter: { type: Object, required: true },
  text: { type: Object, required: true },
});

const files = ref([]);
const fileInputKey = ref(0);
const previewing = ref(false);
const committing = ref(false);
const error = ref(null);
const notice = ref(null);
const result = ref(null);
const overwriteExisting = ref(false);

const items = computed(() => (result.value?.items ?? []).map(props.adapter.toItem));
const byStatus = (status) => computed(() => items.value.filter((i) => i.status === status));
const matched = byStatus('matched');
const missing = byStatus('missing');
const invalid = byStatus('invalid');
const stats = computed(() =>
  result.value?.summary ? props.adapter.stats(result.value.summary) : [],
);

function onFiles(event) {
  files.value = Array.from(event.target.files ?? []);
}

async function runPreview() {
  if (files.value.length === 0) {
    error.value = props.text.noFiles;
    return;
  }
  previewing.value = true;
  error.value = null;
  notice.value = null;
  result.value = null;
  try {
    result.value = await props.adapter.preview(files.value);
    notice.value = 'Pratinjau berhasil. Tidak ada yang disimpan sebelum Anda konfirmasi.';
  } catch (err) {
    error.value = err.message ?? 'Gagal pratinjau.';
  } finally {
    previewing.value = false;
  }
}

async function runCommit() {
  if (!result.value?.importToken) return;
  committing.value = true;
  error.value = null;
  notice.value = null;
  try {
    const d = await props.adapter.commit(result.value.importToken, overwriteExisting.value);
    notice.value = props.adapter.commitNotice(d);
    result.value = null;
    files.value = [];
    fileInputKey.value += 1;
  } catch (err) {
    error.value = err.message ?? 'Gagal commit.';
  } finally {
    committing.value = false;
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold tracking-tight">{{ text.title }}</h1>
        <p class="text-sm text-muted-foreground">
          Cocokkan nama file dengan <span class="font-mono">{{ text.codeName }}</span>. Pratinjau
          dulu, lalu konfirmasi. Tidak ada yang disimpan sebelum konfirmasi.
        </p>
      </div>
      <RouterLink
        :to="text.backTo"
        class="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted"
      >
        {{ text.backLabel }}
      </RouterLink>
    </div>

    <div class="rounded-2xl border bg-card p-5 shadow-sm">
      <form class="space-y-4" @submit.prevent="runPreview">
        <label class="block space-y-1 text-sm">
          <span class="font-medium">{{ text.fileLabel }}</span>
          <input
            :key="fileInputKey"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            @change="onFiles"
          />
        </label>
        <p class="text-xs text-muted-foreground">
          {{ text.exampleIntro }} <span class="font-mono">{{ text.exampleFile }}</span> →
          {{ text.exampleCode }}.
        </p>
        <Button type="submit" :disabled="previewing || files.length === 0" class="min-h-11">
          {{ previewing ? 'Memproses Pratinjau...' : 'Unggah & Pratinjau' }}
        </Button>
      </form>
    </div>

    <ImportMessages :error="error" :notice="notice" />

    <div v-if="result?.summary" class="space-y-6 rounded-2xl border bg-card p-5 shadow-sm">
      <h2 class="text-lg font-semibold">Ringkasan Pratinjau</h2>
      <div class="grid gap-3 text-sm sm:grid-cols-5">
        <div v-for="s in stats" :key="s.label" class="rounded-xl border p-3">
          <div class="text-muted-foreground">{{ s.label }}</div>
          <div class="text-xl font-bold" :class="s.tone">{{ s.value }}</div>
        </div>
      </div>

      <div v-if="matched.length > 0" class="space-y-2">
        <h3 class="font-semibold text-success">Cocok ({{ matched.length }})</h3>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <!-- min-w-0: tanpa ini teks truncate melebarkan kolom grid melewati layar HP. -->
          <div
            v-for="(it, idx) in matched"
            :key="idx"
            class="flex min-w-0 gap-3 rounded-xl border p-3"
          >
            <img
              v-if="it.hasPreview && it.tempFileName"
              :src="adapter.previewUrl(result.importToken, it.tempFileName)"
              :alt="it.matchedKode ?? it.kode"
              class="h-16 w-16 shrink-0 rounded border bg-muted object-cover"
            />
            <div v-else class="h-16 w-16 shrink-0 rounded border bg-muted" />
            <div class="min-w-0 text-sm">
              <div class="font-mono text-xs">{{ it.matchedKode }}</div>
              <div class="truncate font-medium">{{ it.matchedLabel }}</div>
              <div class="truncate text-xs text-muted-foreground">{{ it.originalName }}</div>
              <span
                v-if="it.hasExisting"
                class="mt-1 inline-block rounded bg-warning/15 px-1.5 py-0.5 text-[11px] text-warning"
              >
                {{ text.existingBadge }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="missing.length > 0" class="space-y-2">
        <h3 class="font-semibold text-warning">{{ text.missingHeading }} ({{ missing.length }})</h3>
        <ul class="list-disc pl-5 text-sm">
          <li v-for="(it, idx) in missing" :key="idx" class="break-all">
            <span class="font-mono">{{ it.originalName }}</span> → kode
            <span class="font-mono">{{ it.kode }}</span> tidak ada
          </li>
        </ul>
      </div>

      <div v-if="invalid.length > 0" class="space-y-2">
        <h3 class="font-semibold text-destructive">Gagal validasi ({{ invalid.length }})</h3>
        <ul class="list-disc pl-5 text-sm">
          <li v-for="(it, idx) in invalid" :key="idx" class="break-words">
            <span class="font-mono">{{ it.originalName }}</span>: {{ it.reason }}
          </li>
        </ul>
      </div>

      <div v-if="result.importToken" class="space-y-3 border-t pt-4">
        <label class="flex min-h-11 items-center gap-2 text-sm">
          <input v-model="overwriteExisting" type="checkbox" class="h-5 w-5" />
          {{ text.overwriteLabel }}
        </label>
        <div class="flex flex-wrap gap-3">
          <Button
            :disabled="committing"
            class="min-h-11 bg-success text-success-foreground hover:bg-success/90"
            @click="runCommit"
          >
            {{ committing ? 'Menyimpan...' : text.commitLabel }}
          </Button>
          <p class="self-center text-xs text-muted-foreground">{{ text.commitHint }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
