<script setup>
import { ref } from 'vue';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

import { KRITERIA } from './product-form.js';

const form = defineModel({ type: Object, required: true });
defineProps({
  editing: { type: Boolean, default: false },
  saving: { type: Boolean, default: false },
  uploading: { type: Boolean, default: false },
});
const emit = defineEmits(['save', 'cancel', 'upload']);

const INPUT = 'flex h-11 w-full rounded-lg border border-input bg-background px-3';

const root = ref(null);
/**
 * Dipanggil halaman setelah form selesai terbuka: fokus ke kolom pertama, kecuali admin sudah
 * pindah ke kolom lain selama animasi (merebut fokus membuat ketikan masuk ke kolom yang salah).
 */
function focus() {
  if (root.value?.contains(document.activeElement)) return;
  root.value?.querySelector('input')?.focus();
}
defineExpose({ focus });

function onFile(event) {
  const file = event.target.files?.[0];
  if (file) emit('upload', file);
  event.target.value = '';
}
</script>

<template>
  <div ref="root" class="max-w-4xl rounded-xl border bg-card p-5" @keydown.esc="emit('cancel')">
    <h2 class="text-lg font-semibold">{{ editing ? 'Edit produk' : 'Tambah produk' }}</h2>
    <div class="mt-4 grid gap-4 sm:grid-cols-2">
      <label v-if="!editing" class="space-y-1 text-sm">
        <span class="font-medium">Kode produk</span>
        <input v-model="form.kode" :class="INPUT" placeholder="mis. PRD-001" />
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Grup produk</span>
        <input v-model="form.grup" :class="INPUT" />
      </label>
      <label class="space-y-1 text-sm sm:col-span-2">
        <span class="font-medium">Nama produk</span>
        <input v-model="form.nama" :class="INPUT" />
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Kategori</span>
        <input v-model="form.kategori" :class="INPUT" />
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Harga normal (Rp)</span>
        <input v-model="form.hargaNormal" type="number" min="1" :class="INPUT" />
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Harga diskon (opsional)</span>
        <input v-model="form.hargaDiskon" type="number" min="1" :class="INPUT" />
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Rating (0-5)</span>
        <input v-model="form.rating" type="number" min="0" max="5" step="0.1" :class="INPUT" />
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Jumlah terjual</span>
        <input v-model="form.jumlahTerjual" type="number" min="0" :class="INPUT" />
      </label>
      <fieldset class="space-y-2 text-sm sm:col-span-2">
        <legend class="font-medium">Ongkir</legend>
        <div class="flex min-h-11 items-center gap-3">
          <Switch id="gratis-ongkir" v-model="form.gratisOngkir" />
          <Label for="gratis-ongkir" class="font-normal">Gratis ongkir</Label>
        </div>
        <label v-if="!form.gratisOngkir" class="block max-w-xs space-y-1">
          <span class="font-medium">Ongkir (Rp)</span>
          <input
            v-model="form.ongkir"
            type="number"
            min="1"
            step="1"
            inputmode="numeric"
            :class="INPUT"
            placeholder="mis. 12000"
          />
        </label>
        <p class="text-xs text-muted-foreground">
          Ditagih sekali per produk di keranjang, berapa pun jumlah yang dibeli. Ikut mengurangi
          saldo responden. Perubahan hanya berlaku untuk responden yang katalognya belum dibuat.
        </p>
      </fieldset>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Tipe kriteria</span>
        <select v-model="form.kriteria" :class="INPUT">
          <option v-for="k in KRITERIA" :key="k" :value="k">{{ k }}</option>
        </select>
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">URL foto (https, opsional)</span>
        <input v-model="form.fotoUrl" :class="INPUT" placeholder="https://..." />
        <span class="text-xs text-muted-foreground">
          Dipakai hanya bila produk belum punya foto upload. Link luar/Google Drive bukan gambar
          langsung.
        </span>
      </label>
      <div v-if="editing" class="space-y-1 text-sm">
        <label for="product-photo" class="font-medium">
          Upload foto produk (jpg/png/webp, maks 2 MB)
        </label>
        <input
          id="product-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
          :disabled="uploading"
          @change="onFile"
        />
        <span class="text-xs text-muted-foreground">
          Foto dinormalisasi (maks sisi 1200px), nama file diacak.
        </span>
      </div>
      <label class="space-y-1 text-sm sm:col-span-2">
        <span class="font-medium">Deskripsi (opsional)</span>
        <textarea
          v-model="form.deskripsi"
          class="min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2"
        />
      </label>
      <label class="flex min-h-11 items-center gap-2 text-sm">
        <input v-model="form.isActive" type="checkbox" class="h-5 w-5" />
        Aktif
      </label>
    </div>
    <div class="mt-4 flex gap-2">
      <Button :disabled="saving" @click="emit('save')">
        {{ saving ? 'Menyimpan...' : 'Simpan' }}
      </Button>
      <Button variant="outline" @click="emit('cancel')">Batal</Button>
    </div>
  </div>
</template>
