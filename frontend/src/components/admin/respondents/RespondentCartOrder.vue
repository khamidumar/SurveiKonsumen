<script setup>
import { formatRupiah } from '@survei/shared/money.js';
import { formatWibDateTime } from '@survei/shared/time.js';
import { computed } from 'vue';

import DetailCard from './DetailCard.vue';
import DetailList from './DetailList.vue';
import ScrollRegion from '@/components/common/ScrollRegion.vue';

const props = defineProps({
  cart: { type: Object, required: true },
  order: { type: Object, default: null },
});

const ongkirText = (value) => (value ? formatRupiah(value) : 'Gratis');

const orderRows = computed(() => {
  const o = props.order;
  if (!o) return [];
  return [
    ['Saldo awal', formatRupiah(o.saldoAwal)],
    ['Total bayar (barang + ongkir)', formatRupiah(o.totalBelanja)],
    ['Total ongkir', ongkirText(o.totalOngkir)],
    ['Sisa saldo', formatRupiah(o.sisaSaldo)],
    ['Jumlah item', String(o.jumlahItem)],
    ['Kategori dominan', o.kategoriDominan ?? '-'],
    ['Kriteria dominan', o.kriteriaDominan ?? '-'],
    ['Waktu', formatWibDateTime(o.createdAt)],
  ];
});
</script>

<template>
  <div class="grid gap-4 lg:grid-cols-2">
    <DetailCard :title="`Keranjang saat ini (${cart.jumlahItem} item)`">
      <p v-if="cart.items.length === 0" class="text-sm text-muted-foreground">Keranjang kosong.</p>
      <div v-else>
        <ScrollRegion label="Tabel keranjang">
          <table class="w-full min-w-[420px] text-sm">
            <thead class="bg-muted/40 text-left">
              <tr>
                <th class="p-2 font-medium">Produk</th>
                <th class="p-2 font-medium">Harga</th>
                <th class="p-2 font-medium">Qty</th>
                <th class="p-2 font-medium">Subtotal</th>
                <th class="p-2 font-medium">Ongkir</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in cart.items" :key="item.productId" class="border-t">
                <td class="p-2">
                  <div class="font-medium">{{ item.nama }}</div>
                  <div class="font-mono text-xs text-muted-foreground">{{ item.kode }}</div>
                </td>
                <td class="whitespace-nowrap p-2">{{ formatRupiah(item.hargaSatuan) }}</td>
                <td class="p-2">{{ item.qty }}</td>
                <td class="whitespace-nowrap p-2">{{ formatRupiah(item.subtotal) }}</td>
                <td class="whitespace-nowrap p-2">{{ ongkirText(item.ongkir) }}</td>
              </tr>
            </tbody>
          </table>
        </ScrollRegion>
        <p class="mt-2 text-sm font-semibold">
          Total bayar: {{ formatRupiah(cart.total) }}
          <span class="font-normal text-muted-foreground">
            (ongkir {{ ongkirText(cart.totalOngkir) }})
          </span>
        </p>
      </div>
    </DetailCard>

    <DetailCard title="Transaksi">
      <p v-if="!order" class="text-sm text-muted-foreground">Belum checkout.</p>
      <div v-else class="space-y-2 text-sm">
        <DetailList :rows="orderRows" />
        <ScrollRegion label="Tabel item pesanan">
          <table class="w-full min-w-[420px] text-sm">
            <thead class="bg-muted/40 text-left">
              <tr>
                <th class="p-2 font-medium">Produk</th>
                <th class="p-2 font-medium">Qty</th>
                <th class="p-2 font-medium">Subtotal</th>
                <th class="p-2 font-medium">Ongkir</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in order.items" :key="item.productId" class="border-t">
                <td class="p-2">
                  <div class="font-medium">{{ item.nama }}</div>
                  <div class="font-mono text-xs text-muted-foreground">{{ item.kode }}</div>
                </td>
                <td class="p-2">{{ item.qty }}</td>
                <td class="whitespace-nowrap p-2">{{ formatRupiah(item.subtotal) }}</td>
                <td class="whitespace-nowrap p-2">{{ ongkirText(item.ongkir) }}</td>
              </tr>
            </tbody>
          </table>
        </ScrollRegion>
      </div>
    </DetailCard>
  </div>
</template>
