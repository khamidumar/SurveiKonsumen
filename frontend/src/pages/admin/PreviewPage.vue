<script setup>
import { useQuery, useQueryClient } from '@tanstack/vue-query';
import { formatWibDateTime } from '@survei/shared/time.js';
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';

import { listPreviewRespondents, purgePreview, startPreview } from '@/api/admin/preview.js';
import { STATUS_CLASS, STATUS_LABEL } from '@/components/admin/respondents/respondent-format.js';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

const queryClient = useQueryClient();
const { data, isPending, error, refetch } = useQuery({
  queryKey: ['admin-preview-respondents'],
  queryFn: listPreviewRespondents,
});
const items = computed(() => data.value?.items ?? []);

const STAGES = [
  { value: 'START', label: 'Data diri', desc: 'Mulai dari awal, seperti responden baru.' },
  { value: 'SURVEY', label: 'Survei', desc: 'Langsung ke halaman soal pertama.' },
  { value: 'SHOP', label: 'Belanja', desc: 'Langsung ke katalog. Survei dilewati tanpa jawaban.' },
];
const stage = ref('START');

const starting = ref(false);
const startError = ref('');
async function onStart() {
  starting.value = true;
  startError.value = '';
  try {
    const { startPath } = await startPreview(stage.value);
    // Muat ulang penuh: cache sesi responden lama tidak boleh terbawa.
    window.location.assign(startPath);
  } catch (err) {
    startError.value = err.message ?? 'Gagal memulai pratinjau.';
    starting.value = false;
  }
}

const confirmation = ref('');
const purging = ref(false);
const purgeError = ref('');
const purgeDone = ref('');
async function onPurge() {
  purging.value = true;
  purgeError.value = '';
  purgeDone.value = '';
  try {
    const { deleted } = await purgePreview();
    confirmation.value = '';
    purgeDone.value = `${deleted.respondents} responden pratinjau dihapus.`;
    queryClient.invalidateQueries({ queryKey: ['admin-preview-respondents'] });
  } catch (err) {
    purgeError.value = err.message ?? 'Gagal menghapus data pratinjau.';
  } finally {
    purging.value = false;
  }
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold tracking-tight">Pratinjau Responden</h1>
      <p class="max-w-3xl text-sm text-muted-foreground">
        Coba alur responden yang asli (data diri, survei, belanja, struk) sebelum survei dibuka.
        Data pratinjau tidak masuk dashboard, daftar responden, maupun ekspor.
      </p>
    </div>

    <section class="rounded-xl border bg-card p-6" aria-labelledby="preview-start">
      <h2 id="preview-start" class="text-lg font-semibold">Mulai pratinjau</h2>
      <ol class="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
        <li>Tutup survei di Pengaturan bila sedang ada perubahan.</li>
        <li>Ubah soal, produk, atau pengaturan.</li>
        <li>Jalankan pratinjau dan periksa setiap tahap.</li>
        <li>Buka survei kembali.</li>
      </ol>
      <p class="mt-3 max-w-3xl text-sm text-muted-foreground">
        Pratinjau berlaku 2 jam di browser ini dan tetap bisa dipakai walau survei ditutup. Tombol
        <strong class="text-foreground">Keluar</strong> di tepi kiri layar responden membawa Anda
        kembali ke sini.
      </p>

      <p id="preview-stage-label" class="mt-5 text-sm font-medium">Mulai dari</p>
      <RadioGroup
        v-model="stage"
        aria-labelledby="preview-stage-label"
        class="mt-2 grid gap-2 md:grid-cols-3"
      >
        <Label
          v-for="s in STAGES"
          :key="s.value"
          :for="`preview-stage-${s.value}`"
          class="flex min-h-touch cursor-pointer items-start gap-3 rounded-lg border p-3 font-normal transition-colors hover:bg-muted has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
        >
          <RadioGroupItem :id="`preview-stage-${s.value}`" :value="s.value" class="mt-0.5" />
          <span>
            <span class="block text-sm font-semibold">{{ s.label }}</span>
            <span class="mt-0.5 block text-xs text-muted-foreground">{{ s.desc }}</span>
          </span>
        </Label>
      </RadioGroup>
      <p v-if="stage !== 'START'" class="mt-2 text-xs text-muted-foreground">
        Data diri diisi otomatis atas nama "Pratinjau Admin".
      </p>

      <p v-if="startError" class="mt-3 text-sm text-destructive" role="alert">{{ startError }}</p>
      <Button class="mt-4 min-h-11" :disabled="starting" @click="onStart">
        {{ starting ? 'Menyiapkan...' : 'Mulai pratinjau' }}
      </Button>
    </section>

    <section class="rounded-xl border bg-card" aria-labelledby="preview-list">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b p-4">
        <h2 id="preview-list" class="text-lg font-semibold">Riwayat pratinjau</h2>
        <span class="text-xs text-muted-foreground">100 terbaru</span>
      </div>
      <p v-if="isPending" class="p-6 text-sm text-muted-foreground" role="status">
        Memuat riwayat pratinjau...
      </p>
      <div v-else-if="error && !data" class="space-y-3 p-6" role="alert">
        <p class="text-sm text-destructive">
          {{ error.message ?? 'Gagal memuat riwayat pratinjau.' }}
        </p>
        <Button variant="outline" class="min-h-11" @click="refetch()">Coba lagi</Button>
      </div>
      <p v-else-if="items.length === 0" class="p-6 text-sm text-muted-foreground">
        Belum ada pratinjau. Pilih titik mulai lalu tekan "Mulai pratinjau" untuk mencoba alurnya.
      </p>
      <ul v-else class="divide-y" data-testid="preview-list">
        <li
          v-for="row in items"
          :key="row.id"
          class="flex flex-wrap items-center justify-between gap-3 p-4"
        >
          <div class="min-w-0 space-y-1">
            <p class="truncate font-medium">
              <span class="mr-2 font-mono text-xs text-muted-foreground">{{
                row.idResponden
              }}</span>
              {{ row.nama }}
            </p>
            <p class="text-xs text-muted-foreground">
              Mulai {{ formatWibDateTime(row.startedAt) }}
            </p>
          </div>
          <div class="flex items-center gap-3">
            <span class="rounded px-2 py-0.5 text-xs" :class="STATUS_CLASS[row.status]">
              {{ STATUS_LABEL[row.status] }}
            </span>
            <RouterLink
              :to="`/admin/responden/${row.id}`"
              class="inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            >
              Detail
            </RouterLink>
          </div>
        </li>
      </ul>
    </section>

    <section
      class="rounded-xl border border-destructive/30 bg-card p-6"
      aria-labelledby="preview-purge"
    >
      <h2 id="preview-purge" class="text-lg font-semibold text-destructive">
        Hapus data pratinjau
      </h2>
      <p class="mt-2 max-w-3xl text-sm text-muted-foreground">
        Menghapus semua responden pratinjau beserta jawaban, katalog, keranjang, dan log-nya. Data
        responden asli tidak tersentuh.
      </p>
      <p v-if="purgeError" class="mt-3 text-sm text-destructive" role="alert">{{ purgeError }}</p>
      <p v-if="purgeDone" class="mt-3 text-sm text-success" role="status">{{ purgeDone }}</p>
      <form
        class="mt-4 flex flex-wrap items-end gap-3"
        @submit.prevent="confirmation === 'HAPUS' && !purging && onPurge()"
      >
        <div class="space-y-2">
          <Label for="previewPurgeConfirmation">
            Ketik <span class="font-mono">HAPUS</span> untuk konfirmasi
          </Label>
          <Input
            id="previewPurgeConfirmation"
            v-model="confirmation"
            placeholder="HAPUS"
            autocomplete="off"
            class="w-48"
          />
        </div>
        <Button
          type="submit"
          variant="destructive"
          class="min-h-11"
          :disabled="confirmation !== 'HAPUS' || purging"
        >
          {{ purging ? 'Menghapus...' : 'Hapus data pratinjau' }}
        </Button>
      </form>
    </section>
  </div>
</template>
