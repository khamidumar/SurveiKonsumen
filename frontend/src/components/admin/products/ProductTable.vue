<script setup>
import { Pencil, Trash2 } from '@lucide/vue';
import { formatRupiah } from '@survei/shared/money.js';

import { Button } from '@/components/ui/button';
import ScrollRegion from '@/components/common/ScrollRegion.vue';

defineProps({
  products: { type: Array, required: true },
});
const emit = defineEmits(['edit', 'remove']);

const terjual = (n) => n.toLocaleString('id-ID');
</script>

<template>
  <ScrollRegion label="Tabel produk">
    <table class="w-full min-w-[980px] text-sm">
      <thead class="bg-muted/40 text-left">
        <tr>
          <th class="p-3 font-medium">Kode</th>
          <th class="p-3 font-medium">Produk</th>
          <th class="p-3 font-medium">Grup</th>
          <th class="p-3 font-medium">Kriteria</th>
          <th class="p-3 font-medium">Harga</th>
          <th class="p-3 font-medium">Ongkir</th>
          <th class="p-3 font-medium">Rating</th>
          <th class="p-3 font-medium">Status</th>
          <th class="p-3 font-medium">Aksi</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="p in products" :key="p.id" class="border-t align-top">
          <td class="p-3 font-mono text-xs">{{ p.kode }}</td>
          <td class="p-3">
            <div class="font-medium">{{ p.nama }}</div>
            <div class="text-xs text-muted-foreground">
              {{ p.kategori }} · terjual {{ terjual(p.jumlahTerjual) }}
            </div>
          </td>
          <td class="p-3">{{ p.grup }}</td>
          <td class="p-3 text-xs">{{ p.kriteria }}</td>
          <td class="p-3">
            <div v-if="p.hargaDiskon">
              <span class="font-medium">{{ formatRupiah(p.hargaDiskon) }}</span>
              {{ ' ' }}
              <span class="text-xs text-muted-foreground line-through">
                {{ formatRupiah(p.hargaNormal) }}
              </span>
            </div>
            <div v-else>
              <span class="font-medium">{{ formatRupiah(p.hargaNormal) }}</span>
            </div>
            <span
              v-if="p.discountPercent"
              class="mt-1 inline-block rounded bg-destructive/15 px-1.5 py-0.5 text-[11px] text-destructive"
            >
              -{{ p.discountPercent }}%
            </span>
          </td>
          <td class="whitespace-nowrap p-3">
            <span v-if="p.ongkir === 0" class="text-xs font-medium text-success">Gratis</span>
            <span v-else>{{ formatRupiah(p.ongkir) }}</span>
          </td>
          <td class="p-3">{{ p.rating.toFixed(1) }}</td>
          <td class="p-3">
            <span v-if="p.isActive" class="rounded bg-success/15 px-2 py-0.5 text-xs text-success">
              Aktif
            </span>
            <span v-else class="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              Nonaktif
            </span>
          </td>
          <td class="p-3">
            <div class="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                class="min-h-11 min-w-11"
                :aria-label="`Edit ${p.kode}`"
                @click="emit('edit', p)"
              >
                <Pencil class="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                class="min-h-11 min-w-11 text-destructive"
                :aria-label="`Hapus ${p.kode}`"
                @click="emit('remove', p)"
              >
                <Trash2 class="size-4" />
              </Button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </ScrollRegion>
</template>
