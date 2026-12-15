<script setup>
import { Pencil, Trash2 } from '@lucide/vue';
import { PRODUCT_CRITERIA_LABEL } from '@survei/shared/constants.js';

import ProductPrice from '@/components/admin/products/ProductPrice.vue';
import { Button } from '@/components/ui/button';

defineProps({
  products: { type: Array, required: true },
});
const emit = defineEmits(['edit', 'remove']);

// Baris masuk bergilir 40 ms, dibatasi 8 langkah agar halaman 20 baris tidak terasa lambat.
const stagger = (index) => ({ '--i': Math.min(index, 8) });
const terjual = (n) => n.toLocaleString('id-ID');
const kriteriaLabel = (k) => PRODUCT_CRITERIA_LABEL[k] ?? k;
</script>

<template>
  <!-- Layar lebar: tabel ringkas yang muat tanpa geser ke samping. -->
  <table class="hidden w-full table-fixed text-sm lg:table" aria-label="Tabel produk">
    <thead class="bg-muted/40 text-left">
      <tr>
        <th class="w-[30%] p-3 font-medium">Produk</th>
        <th class="w-[20%] p-3 font-medium">Grup &amp; kriteria</th>
        <th class="w-[20%] p-3 font-medium">Harga</th>
        <th class="w-[8%] p-3 font-medium">Rating</th>
        <th class="w-[10%] p-3 font-medium">Status</th>
        <th class="w-[112px] p-3 font-medium"><span class="sr-only">Aksi</span></th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="(p, index) in products"
        :key="p.id"
        class="rise border-t align-top transition-colors duration-150 focus-within:bg-muted/70 hover:bg-muted/70"
        :style="stagger(index)"
      >
        <td class="break-words p-3">
          <div class="font-medium">{{ p.nama }}</div>
          <div class="mt-0.5 text-xs text-muted-foreground">
            <span class="font-mono">{{ p.kode }}</span> · {{ p.kategori }} · terjual
            {{ terjual(p.jumlahTerjual) }}
          </div>
        </td>
        <td class="break-words p-3">
          <div>{{ p.grup }}</div>
          <div class="mt-0.5 text-xs text-muted-foreground">{{ kriteriaLabel(p.kriteria) }}</div>
        </td>
        <td class="p-3"><ProductPrice :product="p" /></td>
        <td class="p-3">{{ p.rating.toFixed(1) }}</td>
        <td class="p-3">
          <span v-if="p.isActive" class="rounded bg-success/15 px-2 py-0.5 text-xs text-success">
            Aktif
          </span>
          <span v-else class="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            Nonaktif
          </span>
        </td>
        <td class="p-2">
          <div class="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              class="min-h-11 min-w-11"
              :aria-label="`Edit ${p.kode}`"
              @click="emit('edit', p)"
            >
              <Pencil class="size-4" aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              class="min-h-11 min-w-11 text-destructive"
              :aria-label="`Hapus ${p.kode}`"
              @click="emit('remove', p)"
            >
              <Trash2 class="size-4" aria-hidden="true" />
            </Button>
          </div>
        </td>
      </tr>
    </tbody>
  </table>

  <!-- HP dan tablet: satu kartu per produk. -->
  <ul class="grid gap-3 p-3 md:grid-cols-2 lg:hidden" aria-label="Daftar produk">
    <li
      v-for="(p, index) in products"
      :key="p.id"
      class="rise flex flex-col gap-3 rounded-lg border p-3 text-sm"
      :style="stagger(index)"
    >
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 break-words">
          <p class="font-medium">{{ p.nama }}</p>
          <p class="mt-0.5 text-xs text-muted-foreground">
            <span class="font-mono">{{ p.kode }}</span> · {{ p.kategori }} · terjual
            {{ terjual(p.jumlahTerjual) }}
          </p>
        </div>
        <span
          v-if="p.isActive"
          class="shrink-0 rounded bg-success/15 px-2 py-0.5 text-xs text-success"
        >
          Aktif
        </span>
        <span v-else class="shrink-0 rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          Nonaktif
        </span>
      </div>

      <dl class="grid grid-cols-2 gap-x-3 gap-y-2">
        <div class="min-w-0 break-words">
          <dt class="text-xs text-muted-foreground">Grup</dt>
          <dd>{{ p.grup }}</dd>
        </div>
        <div class="min-w-0 break-words">
          <dt class="text-xs text-muted-foreground">Kriteria</dt>
          <dd>{{ kriteriaLabel(p.kriteria) }}</dd>
        </div>
        <div class="min-w-0">
          <dt class="text-xs text-muted-foreground">Harga</dt>
          <dd><ProductPrice :product="p" /></dd>
        </div>
        <div>
          <dt class="text-xs text-muted-foreground">Rating</dt>
          <dd>{{ p.rating.toFixed(1) }}</dd>
        </div>
      </dl>

      <div class="mt-auto flex justify-end gap-1 border-t pt-2">
        <Button
          variant="ghost"
          class="min-h-11"
          :aria-label="`Edit ${p.kode}`"
          @click="emit('edit', p)"
        >
          <Pencil class="mr-2 size-4" aria-hidden="true" /> Edit
        </Button>
        <Button
          variant="ghost"
          class="min-h-11 text-destructive"
          :aria-label="`Hapus ${p.kode}`"
          @click="emit('remove', p)"
        >
          <Trash2 class="mr-2 size-4" aria-hidden="true" /> Hapus
        </Button>
      </div>
    </li>
  </ul>
</template>
