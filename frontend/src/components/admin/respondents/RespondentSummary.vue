<script setup>
import { GENDER_LABEL, INCOME_RANGE_LABEL, PAYLATER_LABEL } from '@survei/shared/constants.js';
import { formatRupiah } from '@survei/shared/money.js';
import { formatWibDateTime } from '@survei/shared/time.js';
import { computed } from 'vue';

import DetailCard from './DetailCard.vue';
import DetailList from './DetailList.vue';
import { attentionLabel, durationLabel, yesNo } from './respondent-format.js';

const props = defineProps({ respondent: { type: Object, required: true } });

const time = (value) => (value ? formatWibDateTime(value) : '-');
const profile = computed(() => {
  const r = props.respondent;
  return [
    ['Usia', `${r.usia} tahun`],
    ['Jenis kelamin', GENDER_LABEL[r.gender] ?? '-'],
    ['Pendapatan per bulan', INCOME_RANGE_LABEL[r.pendapatan] ?? '-'],
    ['PayLater', PAYLATER_LABEL[r.paylater] ?? '-'],
    ['Tanggal lahir', r.tanggalLahir],
    ['Saldo awal', r.saldoAwal === null ? '-' : formatRupiah(r.saldoAwal)],
    ['Attention check', attentionLabel(r.attentionPassed)],
    ['Duplikat', yesNo(r.dupFlag)],
  ];
});
const times = computed(() => {
  const r = props.respondent;
  return [
    ['Mulai', time(r.startedAt)],
    ['Selesai survei', time(r.surveyDoneAt)],
    ['Mulai belanja', time(r.shoppingStartAt)],
    ['Selesai', time(r.finishedAt)],
  ];
});
const durations = computed(() => {
  const d = props.respondent.durations;
  return [
    ['Total', durationLabel(d.totalMinutes)],
    ['Survei', durationLabel(d.surveyMinutes)],
    ['Belanja', durationLabel(d.shoppingMinutes)],
  ];
});
</script>

<template>
  <div class="grid gap-4 lg:grid-cols-3">
    <DetailCard title="Profil"><DetailList :rows="profile" /></DetailCard>
    <DetailCard title="Waktu"><DetailList :rows="times" /></DetailCard>
    <DetailCard title="Durasi"><DetailList :rows="durations" /></DetailCard>
  </div>
</template>
