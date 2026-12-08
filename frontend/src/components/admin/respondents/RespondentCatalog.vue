<script setup>
import { formatRupiah } from '@survei/shared/money.js';

import DetailCard from './DetailCard.vue';
import { yesNo } from './respondent-format.js';

defineProps({ catalog: { type: Array, required: true } });
const rupiah = (value) => (value === null ? '-' : formatRupiah(value));
</script>

<template>
  <DetailCard :title="`Katalog ditampilkan (${catalog.length})`">
    <p v-if="catalog.length === 0" class="text-sm text-muted-foreground">Katalog belum dibuat.</p>
    <div v-else class="overflow-x-auto">
      <table class="w-full min-w-[900px] text-sm">
        <thead class="bg-muted/40 text-left">
          <tr>
            <th class="p-2 font-medium">Posisi</th>
            <th class="p-2 font-medium">Kode</th>
            <th class="p-2 font-medium">Produk</th>
            <th class="p-2 font-medium">Kriteria</th>
            <th class="p-2 font-medium">Harga</th>
            <th class="p-2 font-medium">Dominan</th>
            <th class="p-2 font-medium">Dilihat</th>
            <th class="p-2 font-medium">Dibeli</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in catalog" :key="item.productId" class="border-t align-top">
            <td class="p-2">{{ item.position }}</td>
            <td class="p-2 font-mono text-xs">{{ item.kode }}</td>
            <td class="p-2">
              <div class="font-medium">{{ item.nama }}</div>
              <div class="text-xs text-muted-foreground">
                {{ item.grup }} · {{ item.kategori }} · {{ item.genderTag }}
              </div>
            </td>
            <td class="p-2 text-xs">{{ item.kriteria }}</td>
            <td class="whitespace-nowrap p-2">
              <template v-if="item.hargaDiskon !== null">
                {{ rupiah(item.hargaDiskon) }}
                <span class="text-xs text-muted-foreground line-through">
                  {{ rupiah(item.hargaNormal) }}
                </span>
              </template>
              <template v-else>{{ rupiah(item.hargaNormal) }}</template>
            </td>
            <td class="p-2">{{ yesNo(item.isDominant) }}</td>
            <td class="p-2">{{ yesNo(item.dilihatDetail) }}</td>
            <td class="p-2">{{ yesNo(item.dibeli) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </DetailCard>
</template>
