<script setup>
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { GENDER_LABEL, INCOME_RANGE_LABEL } from '@survei/shared/constants.js';
import { TYPE_KEYS, TYPE_LABEL } from '@survei/shared/profile/aggregate.js';
import {
  AGE_BANDS,
  RELIABILITY_MIN_N,
  RELIABILITY_THRESHOLD,
  TENDENCY_CODES,
  TENDENCY_LABEL,
} from '@survei/shared/profile/config.js';
import { computed, reactive } from 'vue';

import { summaryExportUrl } from '@/api/admin/respondents.js';
import { getProfileStats } from '@/api/admin/settings.js';
import ErrorState from '@/components/common/ErrorState.vue';
import AdminSkeleton from '@/components/admin/AdminSkeleton.vue';
import { buttonVariants } from '@/components/ui/button';
import ScrollRegion from '@/components/common/ScrollRegion.vue';

import TypeDonut from './TypeDonut.vue';

const GROUP_BY_LABEL = {
  none: 'Tanpa pengelompokan',
  gender: 'Jenis kelamin',
  pendapatan: 'Pendapatan',
  usia: 'Kelompok usia',
  gender_usia: 'Jenis kelamin dan usia',
};

const filters = reactive({
  gender: '',
  pendapatan: '',
  usia: '',
  groupBy: 'gender',
  includeFlagged: false,
});

const { data, isPending, isPlaceholderData, error, refetch } = useQuery({
  queryKey: computed(() => ['admin-stats-profile', { ...filters }]),
  queryFn: () => getProfileStats({ ...filters }),
  placeholderData: keepPreviousData,
});

const INPUT = 'flex h-11 w-full rounded-lg border border-input bg-background px-3';
const TH = 'p-2 text-left font-medium';
const fmt = (n) => n.toLocaleString('id-ID');
const fmtScore = (n) =>
  n === null ? '-' : n.toLocaleString('id-ID', { maximumFractionDigits: 1 });

const hasFilter = computed(() => filters.gender || filters.pendapatan || filters.usia);
function resetFilters() {
  filters.gender = '';
  filters.pendapatan = '';
  filters.usia = '';
}

const overallItems = computed(() =>
  [...data.value.overall.distribution]
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count || TYPE_KEYS.indexOf(a.key) - TYPE_KEYS.indexOf(b.key)),
);
const overallCounted = computed(() => overallItems.value.reduce((sum, d) => sum + d.count, 0));

const percentOf = (group, key) => group.distribution.find((d) => d.key === key)?.percent ?? 0;
/** Arsiran sel mengikuti persen (maks 40% opasitas) agar teks tetap terbaca di dua tema. */
const cellStyle = (percent) => ({
  backgroundColor: `color-mix(in srgb, var(--chart-completed) ${Math.round(percent * 0.4)}%, transparent)`,
});

const reliabilityStatus = (r) => {
  if (r.n < RELIABILITY_MIN_N) return `Perlu ${RELIABILITY_MIN_N} responden (baru ${fmt(r.n)})`;
  if (r.alpha === null) return 'Tidak bisa dihitung';
  return r.acceptable ? 'Layak' : `Di bawah ${RELIABILITY_THRESHOLD.toLocaleString('id-ID')}`;
};
</script>

<template>
  <section aria-labelledby="profile-title" class="space-y-4" data-testid="profile-panel">
    <div>
      <h2 id="profile-title" class="text-lg font-semibold">Kecenderungan belanja responden</h2>
      <p class="mt-0.5 text-xs text-muted-foreground">
        Dihitung dari 60 soal pada responden yang sudah selesai. Aturan pemetaan masih draf untuk
        ditinjau peneliti, jadi baca sebagai pola awal, bukan kesimpulan.
      </p>
    </div>

    <form class="rounded-xl border bg-card p-4" @submit.prevent>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label class="space-y-1 text-sm">
          <span class="font-medium">Jenis kelamin</span>
          <select v-model="filters.gender" :class="INPUT">
            <option value="">Semua</option>
            <option v-for="(label, value) in GENDER_LABEL" :key="value" :value="value">
              {{ label }}
            </option>
          </select>
        </label>
        <label class="space-y-1 text-sm">
          <span class="font-medium">Pendapatan</span>
          <select v-model="filters.pendapatan" :class="INPUT">
            <option value="">Semua</option>
            <option v-for="(label, value) in INCOME_RANGE_LABEL" :key="value" :value="value">
              {{ label }}
            </option>
          </select>
        </label>
        <label class="space-y-1 text-sm">
          <span class="font-medium">Kelompok usia</span>
          <select v-model="filters.usia" :class="INPUT">
            <option value="">Semua</option>
            <option v-for="b in AGE_BANDS" :key="b.key" :value="b.key">{{ b.label }}</option>
          </select>
        </label>
        <label class="space-y-1 text-sm">
          <span class="font-medium">Kelompokkan menurut</span>
          <select v-model="filters.groupBy" :class="INPUT" data-testid="profile-groupby">
            <option v-for="(label, value) in GROUP_BY_LABEL" :key="value" :value="value">
              {{ label }}
            </option>
          </select>
        </label>
      </div>
      <div class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <label class="flex min-h-11 items-center gap-2 text-sm">
          <input v-model="filters.includeFlagged" type="checkbox" class="size-5" />
          <span>Sertakan respons bermasalah (duplikat, gagal cek perhatian, terlalu cepat)</span>
        </label>
        <button
          v-if="hasFilter"
          type="button"
          class="min-h-11 rounded-lg px-3 text-sm underline hover:bg-muted"
          @click="resetFilters"
        >
          Hapus filter
        </button>
        <a
          :href="summaryExportUrl(filters)"
          :class="buttonVariants({ variant: 'outline' })"
          class="min-h-11"
          download
          data-testid="profile-export"
        >
          Ekspor rangkuman sesuai filter
        </a>
      </div>
    </form>

    <AdminSkeleton
      v-if="isPending"
      label="Memuat kecenderungan belanja..."
      variant="panel"
      :rows="4"
    />
    <ErrorState
      v-else-if="error || !data"
      :message="error?.message ?? 'Data tidak tersedia.'"
      @retry="refetch()"
    />
    <p
      v-else-if="data.total === 0"
      class="rounded-xl border bg-card px-4 py-8 text-center text-sm text-muted-foreground"
      data-testid="profile-empty"
    >
      {{
        hasFilter
          ? 'Tidak ada responden selesai yang cocok dengan filter ini. Longgarkan filter di atas.'
          : 'Belum ada responden yang selesai. Profil muncul setelah responden pertama menyelesaikan survei.'
      }}
    </p>
    <div v-else class="stale-fade space-y-4" :aria-busy="isPlaceholderData">
      <p class="text-sm text-muted-foreground" aria-live="polite" data-testid="profile-total">
        {{ fmt(data.total) }} responden dihitung<template v-if="data.excludedFlagged > 0"
          >, {{ fmt(data.excludedFlagged) }} respons bermasalah dikecualikan</template
        >.
      </p>

      <section class="rounded-xl border bg-card p-5 md:p-6" aria-labelledby="profile-dist">
        <h3 id="profile-dist" class="text-sm font-semibold">Sebaran tipe pembeli</h3>
        <p v-if="data.overall.insufficient > 0" class="mt-1 text-xs text-muted-foreground">
          {{ fmt(data.overall.insufficient) }} responden belum cukup data dan tidak masuk persen.
        </p>
        <TypeDonut
          v-if="overallItems.length"
          class="mt-4"
          :items="overallItems"
          :total="overallCounted"
        />
        <p v-else class="mt-3 text-sm text-muted-foreground">Belum ada responden bertipe.</p>
      </section>

      <section
        v-if="data.groups.length"
        class="rounded-xl border bg-card p-5 md:p-6"
        aria-labelledby="profile-groups"
        data-testid="profile-groups"
      >
        <h3 id="profile-groups" class="text-sm font-semibold">
          Tipe pembeli menurut {{ GROUP_BY_LABEL[data.groupBy].toLowerCase() }} (persen per baris)
        </h3>
        <ScrollRegion class="mt-3" label="Tabel tipe pembeli per kelompok">
          <table class="w-full min-w-[720px] text-sm">
            <thead class="bg-muted/40">
              <tr>
                <th scope="col" :class="TH">Kelompok</th>
                <th scope="col" :class="[TH, 'text-right']">n</th>
                <th v-for="k in TYPE_KEYS" :key="k" scope="col" :class="[TH, 'text-right']">
                  {{ TYPE_LABEL[k] }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="g in data.groups" :key="g.key" class="border-t">
                <th scope="row" class="p-2 text-left font-medium">
                  {{ g.label }}
                  <span v-if="g.small" class="block text-xs font-normal text-muted-foreground">
                    sampel kecil, baca hati-hati
                  </span>
                </th>
                <td class="p-2 text-right tabular-nums">{{ fmt(g.n) }}</td>
                <td
                  v-for="k in TYPE_KEYS"
                  :key="k"
                  class="cell-morph p-2 text-right tabular-nums"
                  :style="cellStyle(percentOf(g, k))"
                >
                  {{ percentOf(g, k) }}%
                </td>
              </tr>
            </tbody>
          </table>
        </ScrollRegion>
      </section>

      <section class="rounded-xl border bg-card p-5 md:p-6" aria-labelledby="profile-means">
        <h3 id="profile-means" class="text-sm font-semibold">
          Rata-rata skor kecenderungan (0-100)
        </h3>
        <ScrollRegion class="mt-3" label="Tabel rata-rata skor kecenderungan">
          <table class="w-full min-w-[720px] text-sm">
            <thead class="bg-muted/40">
              <tr>
                <th scope="col" :class="TH">Kelompok</th>
                <th scope="col" :class="[TH, 'text-right']">n</th>
                <th v-for="c in TENDENCY_CODES" :key="c" scope="col" :class="[TH, 'text-right']">
                  {{ TENDENCY_LABEL[c] }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="g in [data.overall, ...data.groups]" :key="g.key" class="border-t">
                <th scope="row" class="p-2 text-left font-medium">{{ g.label }}</th>
                <td class="p-2 text-right tabular-nums">{{ fmt(g.n) }}</td>
                <td
                  v-for="c in TENDENCY_CODES"
                  :key="c"
                  class="cell-morph p-2 text-right tabular-nums"
                  :style="g.means[c] === null ? null : cellStyle(g.means[c])"
                >
                  {{ fmtScore(g.means[c]) }}
                </td>
              </tr>
            </tbody>
          </table>
        </ScrollRegion>
      </section>

      <section class="rounded-xl border bg-card p-5 md:p-6" aria-labelledby="profile-kriteria">
        <h3 id="profile-kriteria" class="text-sm font-semibold">
          Tipe pembeli dan kriteria produk yang dibeli
        </h3>
        <p class="mt-1 text-xs text-muted-foreground">
          Hanya responden yang sudah checkout. Ini sandingan apa adanya, bukan penilaian cocok atau
          tidak.
        </p>
        <p v-if="data.kriteria.length === 0" class="mt-3 text-sm text-muted-foreground">
          Belum ada responden bertipe yang sudah checkout.
        </p>
        <dl v-else class="mt-4 space-y-3 text-sm" data-testid="profile-kriteria">
          <div v-for="row in data.kriteria" :key="row.key">
            <dt class="font-medium">
              {{ row.label }}
              <span class="font-normal text-muted-foreground">(n {{ fmt(row.n) }})</span>
            </dt>
            <dd class="text-muted-foreground">
              {{ row.kriteria.map((k) => `${k.label} ${k.percent}%`).join(', ') }}
            </dd>
          </div>
        </dl>
      </section>

      <section class="rounded-xl border bg-card p-5 md:p-6" aria-labelledby="profile-alpha">
        <h3 id="profile-alpha" class="text-sm font-semibold">Mutu skala (Cronbach alpha)</h3>
        <p class="mt-1 text-xs text-muted-foreground">
          Tiap variabel hanya punya 2 soal skala, jadi alpha rendah wajar. Ambang layak
          {{ RELIABILITY_THRESHOLD.toLocaleString('id-ID') }}, dihitung mulai
          {{ RELIABILITY_MIN_N }}
          responden.
        </p>
        <ScrollRegion class="mt-3" label="Tabel mutu skala">
          <table class="w-full min-w-[480px] text-sm">
            <thead class="bg-muted/40">
              <tr>
                <th scope="col" :class="TH">Kecenderungan</th>
                <th scope="col" :class="[TH, 'text-right']">Soal</th>
                <th scope="col" :class="[TH, 'text-right']">Alpha</th>
                <th scope="col" :class="TH">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in data.reliability" :key="r.code" class="border-t">
                <th scope="row" class="p-2 text-left font-medium">{{ r.label }}</th>
                <td class="p-2 text-right tabular-nums">{{ r.itemCount }}</td>
                <td class="p-2 text-right tabular-nums">
                  {{ r.alpha === null ? '-' : r.alpha.toLocaleString('id-ID') }}
                </td>
                <td class="p-2">{{ reliabilityStatus(r) }}</td>
              </tr>
            </tbody>
          </table>
        </ScrollRegion>
      </section>
    </div>
  </section>
</template>
