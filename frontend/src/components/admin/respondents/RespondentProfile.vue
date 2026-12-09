<script setup>
import { PRODUCT_CRITERIA_LABEL } from '@survei/shared/constants.js';
import {
  LEVEL_LABEL,
  TENDENCY_CODES,
  TENDENCY_HINT,
  TENDENCY_LABEL,
  VARIABLES,
} from '@survei/shared/profile/config.js';
import { computed } from 'vue';

import BarList from '@/components/admin/dashboard/BarList.vue';

import DetailCard from './DetailCard.vue';

const props = defineProps({
  /** `profile` dari GET /api/admin/respondents/:id. */
  profile: { type: Object, required: true },
  /** `answers` responden yang sama, untuk menampilkan teks opsi prioritas. */
  answers: { type: Array, required: true },
});

const CONSISTENCY_TEXT = {
  KONSISTEN: 'Konsisten: pilihan ganda gaya keputusan searah dengan skor skala.',
  CAMPURAN: 'Campuran: pilihan ganda gaya keputusan mengarah ke tipe lain dari skor skala.',
};

const insufficient = computed(() => props.profile.type.kind === 'INSUFFICIENT');

const tendencies = computed(() =>
  TENDENCY_CODES.map((code) => ({ code, ...props.profile.tendencies[code] }))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    .map((t) => ({
      key: t.code,
      label: TENDENCY_LABEL[t.code],
      value: t.score ?? 0,
      text:
        t.score === null
          ? 'Belum cukup data'
          : `${t.score.toLocaleString('id-ID')} · ${LEVEL_LABEL[t.level]}`,
      hint: TENDENCY_HINT[t.code],
    })),
);

const topPattern = computed(() => {
  const { counts, answered, topCodes } = props.profile.choicePattern;
  if (answered === 0 || topCodes.length === 0) return null;
  const names = topCodes.map((c) => TENDENCY_LABEL[c]).join(' dan ');
  return `Dari ${answered} soal pilihan gaya keputusan, paling sering mengarah ke ${names} (${counts[topCodes[0]]} soal).`;
});

const variableLabel = Object.fromEntries(VARIABLES.map((v) => [v.code, v.label]));
const priorities = computed(() =>
  props.profile.priorities.map((p) => {
    const answer = props.answers.find((a) => a.code === p.code);
    return {
      code: p.code,
      label: variableLabel[p.variable] ?? p.variable,
      choice: answer ? `${answer.choiceLetter}. ${answer.choiceText ?? 'Opsi lain'}` : null,
      other: answer?.otherText ?? null,
    };
  }),
);

const kriteria = computed(() =>
  props.profile.kriteriaDominan
    ? (PRODUCT_CRITERIA_LABEL[props.profile.kriteriaDominan] ?? props.profile.kriteriaDominan)
    : null,
);
</script>

<template>
  <DetailCard title="Kecenderungan belanja">
    <p v-if="insufficient" class="text-sm text-muted-foreground" data-testid="profile-empty">
      Belum cukup data. Profil muncul setelah responden menjawab soal skala dari variabel yang
      menyusun tiap kecenderungan.
    </p>
    <div v-else class="space-y-5" data-testid="respondent-profile">
      <div>
        <p class="text-xs text-muted-foreground">Tipe utama</p>
        <p class="mt-0.5 break-words text-xl font-bold tracking-tight" data-testid="profile-type">
          {{ profile.type.label }}
        </p>
        <p v-if="profile.consistency" class="mt-1 text-sm text-muted-foreground">
          {{ CONSISTENCY_TEXT[profile.consistency] }}
        </p>
        <p v-if="topPattern" class="mt-1 text-sm text-muted-foreground">{{ topPattern }}</p>
      </div>

      <div>
        <h3 class="text-sm font-semibold">Skor kecenderungan (0-100)</h3>
        <BarList class="mt-3" :items="tendencies" :max="100" />
      </div>

      <div v-if="priorities.length" data-testid="profile-priorities">
        <h3 class="text-sm font-semibold">Prioritas yang dipilih</h3>
        <dl class="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div v-for="p in priorities" :key="p.code" class="min-w-0">
            <dt class="text-xs text-muted-foreground">{{ p.label }}</dt>
            <dd class="break-words">
              {{ p.choice ?? '-' }}
              <span v-if="p.other" class="text-muted-foreground">({{ p.other }})</span>
            </dd>
          </div>
        </dl>
      </div>

      <p class="text-sm">
        <span class="text-muted-foreground">Kriteria dominan produk yang dibeli: </span>
        <span class="font-medium">{{ kriteria ?? 'belum checkout' }}</span>
      </p>
    </div>
  </DetailCard>
</template>
