<script setup>
import { useQuery } from '@tanstack/vue-query';
import { computed } from 'vue';

import { formatRupiah } from '@survei/shared/money.js';

import { getShoppingStats } from '@/api/admin/settings.js';
import ErrorState from '@/components/common/ErrorState.vue';
import AdminSkeleton from '@/components/admin/AdminSkeleton.vue';

import BarList from './BarList.vue';

const {
  data: s,
  isPending,
  error,
  refetch,
} = useQuery({
  queryKey: ['admin-stats-shopping'],
  queryFn: getShoppingStats,
});

const qtyText = (r) => `${r.qty.toLocaleString('id-ID')} pcs, ${r.buyers} pembeli`;
const toItems = (rows) =>
  rows.map((r) => ({
    key: r.key ?? r.kode,
    label: r.label ?? r.nama,
    value: r.qty,
    text: qtyText(r),
  }));

const facts = computed(() => [
  ['Sudah checkout', `${s.value.orders.toLocaleString('id-ID')} orang`],
  ['Rata-rata total bayar', formatRupiah(s.value.avgTotalBelanja)],
  ['Rata-rata sisa saldo', formatRupiah(s.value.avgSisaSaldo)],
  ['Rata-rata ongkir', formatRupiah(s.value.avgTotalOngkir)],
  [
    'Pernah kena saldo kurang',
    `${s.value.insufficientBalanceRespondents.toLocaleString('id-ID')} orang`,
  ],
]);

const shipping = computed(() => {
  const row = (key, label, { displayed, purchased }) => {
    const rate = displayed === 0 ? 0 : (purchased / displayed) * 100;
    return {
      key,
      label,
      value: rate,
      text: `${rate.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`,
      hint: `${purchased.toLocaleString('id-ID')} dibeli dari ${displayed.toLocaleString('id-ID')} kali tampil`,
    };
  };
  return [
    row('free', 'Gratis ongkir', s.value.shipping.free),
    row('paid', 'Berongkir', s.value.shipping.paid),
  ];
});

const spendItems = (rows) =>
  rows.map((r) => ({
    key: r.key,
    label: r.label,
    value: r.avgTotalBelanja,
    text: formatRupiah(r.avgTotalBelanja),
    hint: `${r.orders.toLocaleString('id-ID')} orang`,
  }));

const blocks = computed(() => [
  { id: 'kriteria', title: 'Terjual per kriteria', items: toItems(s.value.byKriteria) },
  { id: 'kategori', title: 'Terjual per kategori', items: toItems(s.value.byKategori) },
  { id: 'top', title: 'Produk paling banyak dibeli', items: toItems(s.value.topProducts) },
  {
    id: 'ongkir',
    title: 'Peluang dibeli: gratis ongkir vs berongkir',
    items: shipping.value,
    max: Math.max(1, ...shipping.value.map((r) => r.value)),
  },
  {
    id: 'gender',
    title: 'Rata-rata total bayar per jenis kelamin',
    items: spendItems(s.value.byGender),
    format: formatRupiah,
  },
  {
    id: 'pendapatan',
    title: 'Rata-rata total bayar per pendapatan',
    items: spendItems(s.value.byPendapatan),
    format: formatRupiah,
  },
  {
    id: 'paylater',
    title: 'Rata-rata total bayar per pengalaman PayLater',
    items: spendItems(s.value.byPaylater),
    format: formatRupiah,
  },
]);
</script>

<template>
  <section aria-labelledby="shopping-title" class="space-y-4">
    <div>
      <h2 id="shopping-title" class="text-lg font-semibold">Hasil belanja</h2>
      <p class="mt-0.5 text-xs text-muted-foreground">
        Dari responden yang sudah checkout. Angka lengkap per responden ada di ekspor Excel.
      </p>
    </div>

    <AdminSkeleton v-if="isPending" label="Memuat ringkasan belanja..." variant="panel" :rows="4" />
    <ErrorState
      v-else-if="error || !s"
      :message="error?.message ?? 'Data tidak tersedia.'"
      @retry="refetch()"
    />
    <p
      v-else-if="s.orders === 0"
      class="rounded-xl border bg-card px-4 py-8 text-center text-sm text-muted-foreground"
    >
      Belum ada yang checkout. Ringkasan muncul setelah responden pertama menyelesaikan belanja.
    </p>
    <template v-else>
      <dl
        class="grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl border bg-card p-5 md:p-6 lg:grid-cols-5"
        data-testid="shopping-facts"
      >
        <div v-for="[label, value] in facts" :key="label">
          <dt class="text-xs text-muted-foreground">{{ label }}</dt>
          <dd class="mt-0.5 text-lg font-semibold tabular-nums">{{ value }}</dd>
        </div>
      </dl>
      <div class="grid gap-4 lg:grid-cols-2">
        <section
          v-for="b in blocks"
          :key="b.id"
          class="rounded-xl border bg-card p-5 md:p-6"
          :aria-labelledby="`shop-${b.id}`"
          :data-testid="`shop-${b.id}`"
        >
          <h3 :id="`shop-${b.id}`" class="text-sm font-semibold">{{ b.title }}</h3>
          <BarList v-if="b.items.length" class="mt-4" :items="b.items" :max="b.max ?? null" />
          <p v-else class="mt-3 text-sm text-muted-foreground">Belum ada data.</p>
        </section>
      </div>
    </template>
  </section>
</template>
