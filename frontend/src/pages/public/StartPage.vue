<script setup>
import { Loader2 } from '@lucide/vue';
import {
  GENDER_LABEL,
  INCOME_RANGE_LABEL,
  PAYLATER_LABEL,
  PAYLATER_QUESTION,
} from '@survei/shared/constants.js';
import { useQuery, useQueryClient } from '@tanstack/vue-query';
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { getPublicStatus, registerRespondent } from '@/api/respondent.js';
import BrandLogo from '@/components/BrandLogo.vue';
import FieldStamp from '@/components/respondent/FieldStamp.vue';
import PreviewPill from '@/components/respondent/PreviewPill.vue';
import RegistrationSelect from '@/components/respondent/RegistrationSelect.vue';
import StepRail from '@/components/respondent/StepRail.vue';
import { Button } from '@/components/ui/button';
import { useTicketTransition } from '@/composables/useTicketTransition.js';
import {
  clearDraft,
  EMPTY_DRAFT,
  isRegistrationComplete,
  missingRegistrationFields,
  readDraft,
  REGISTRATION_FIELDS,
  validateRegistration,
  writeDraft,
} from '@/lib/registration-draft.js';
import { cn } from '@/lib/utils.js';

const toOptions = (labels) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const GENDER_OPTIONS = toOptions(GENDER_LABEL);
const INCOME_OPTIONS = toOptions(INCOME_RANGE_LABEL);
const PAYLATER_OPTIONS = toOptions(PAYLATER_LABEL);
const INPUT_CLASS =
  'flex min-h-[3.25rem] w-full min-w-0 border-[3px] px-3 py-2 text-base font-semibold transition-colors placeholder:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';
const LABEL_CLASS = 'mb-3.5 block text-[0.8125rem] font-extrabold uppercase';

const router = useRouter();
const queryClient = useQueryClient();
const { play } = useTicketTransition();
// Guard /mulai sudah memuat status; di sini hanya membaca cache untuk penanda pratinjau.
const { data: publicStatus } = useQuery({ queryKey: ['public-status'], queryFn: getPublicStatus });
const values = reactive({ ...EMPTY_DRAFT });
const errors = reactive({});
const submitError = ref(null);
const loading = ref(false);
// Tanggal lokal perangkat (bukan UTC): sebelum jam 07.00 WIB `toISOString()` masih kemarin.
const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
// Batas bawah picker = usia maksimal PRD (100 tahun), supaya tahun tak terlalu jauh bisa dipilih.
const oldest = `${now.getFullYear() - 100}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

const fieldRefs = Object.fromEntries(REGISTRATION_FIELDS.map((key) => [key, ref(null)]));
const namaRef = fieldRefs.nama;
const tanggalRef = fieldRefs.tanggalLahir;
const genderRef = fieldRefs.gender;
const pendapatanRef = fieldRefs.pendapatan;
const paylaterRef = fieldRefs.paylater;

onMounted(() => {
  const draft = readDraft();
  if (draft) Object.assign(values, draft);
});
watch(values, (v) => writeDraft(v), { deep: true });

const isComplete = computed(() => isRegistrationComplete(values));

// Tombol tetap terkunci sampai lengkap (PRD FR-R-04), tapi alasannya selalu terbaca.
const MISSING_LABEL = {
  nama: 'Nama lengkap',
  tanggalLahir: 'Tanggal lahir',
  gender: 'Jenis kelamin',
  pendapatan: 'Pendapatan',
  paylater: 'Jawaban PayLater',
};
const missingFields = computed(() =>
  missingRegistrationFields(values).map((key) => MISSING_LABEL[key]),
);

// Cap "SAH" per kolom. Nama menunggu sampai selesai diketik.
const typingNama = ref(false);
const stamped = computed(() => {
  const invalid = validateRegistration(values);
  return Object.fromEntries(
    REGISTRATION_FIELDS.map((key) => [
      key,
      !invalid[key] && !errors[key] && !(key === 'nama' && typingNama.value),
    ]),
  );
});

function setField(field, value) {
  values[field] = value;
  delete errors[field];
}

async function onSubmit() {
  submitError.value = null;
  const next = validateRegistration(values);
  for (const key of REGISTRATION_FIELDS) delete errors[key];
  Object.assign(errors, next);
  const first = REGISTRATION_FIELDS.find((key) => next[key]);
  if (first) {
    fieldRefs[first].value?.focus();
    return;
  }

  loading.value = true;
  try {
    await registerRespondent({
      nama: values.nama.trim(),
      tanggalLahir: values.tanggalLahir,
      gender: values.gender,
      pendapatan: values.pendapatan,
      paylater: values.paylater,
    });
    clearDraft();
    queryClient.removeQueries({ queryKey: ['me'] });
  } catch (err) {
    if (err.code === 'SURVEY_CLOSED') {
      await router.push('/ditutup');
      return;
    }
    submitError.value =
      err.code === 'NETWORK_ERROR'
        ? 'Terjadi kesalahan jaringan. Coba lagi.'
        : (err.message ?? 'Data belum bisa disimpan. Coba periksa lagi.');
    loading.value = false;
    return;
  }
  // `loading` tetap true: tombol simpan tidak boleh aktif lagi selama karcis tampil.
  try {
    await play(() => router.push('/petunjuk'));
  } catch {
    // Data sudah tersimpan; bila halaman gagal dimuat, muat ulang penuh ke tujuan.
    window.location.assign('/petunjuk');
  }
}
</script>

<template>
  <div class="stamp-page">
    <header class="h-14 border-b-4 bg-background">
      <div class="mx-auto flex h-full w-full max-w-lg items-center gap-2.5 px-4">
        <BrandLogo img-class="size-7" />
        <StepRail :current="1" />
      </div>
    </header>

    <main class="mx-auto w-full max-w-lg px-4 pb-10 pt-6">
      <form class="stamp-paper space-y-6" novalidate @submit.prevent="onSubmit">
        <div>
          <h1 class="stamp-title">Data diri</h1>
          <p class="mt-3 text-[0.9375rem] text-muted-foreground">
            Isi sebentar saja. Kalau terputus, buka lagi link ini di browser yang sama untuk
            melanjutkan.
          </p>
        </div>

        <div
          v-if="submitError"
          class="border-[3px] border-destructive p-3 text-sm font-semibold text-destructive"
          role="alert"
        >
          {{ submitError }}
        </div>

        <div>
          <label for="nama" :class="LABEL_CLASS">
            Nama lengkap <span class="text-destructive" aria-hidden="true">*</span>
          </label>
          <div class="relative">
            <input
              id="nama"
              ref="namaRef"
              name="nama"
              type="text"
              autocomplete="name"
              autocapitalize="words"
              maxlength="100"
              enterkeyhint="next"
              required
              :value="values.nama"
              :class="
                cn(
                  INPUT_CLASS,
                  stamped.nama ? 'bg-surface' : 'bg-background',
                  errors.nama ? 'border-destructive' : 'border-input',
                )
              "
              placeholder="Nama Anda"
              :aria-invalid="Boolean(errors.nama)"
              :aria-describedby="errors.nama ? 'nama-error' : undefined"
              @focus="typingNama = true"
              @blur="typingNama = false"
              @input="setField('nama', $event.target.value)"
            />
            <FieldStamp :show="stamped.nama" />
          </div>
          <p v-if="errors.nama" id="nama-error" class="mt-1.5 text-sm text-destructive">
            {{ errors.nama }}
          </p>
        </div>

        <div>
          <label for="tanggalLahir" :class="LABEL_CLASS">
            Tanggal lahir <span class="text-destructive" aria-hidden="true">*</span>
          </label>
          <div class="relative">
            <input
              id="tanggalLahir"
              ref="tanggalRef"
              name="tanggalLahir"
              type="date"
              autocomplete="bday"
              required
              :value="values.tanggalLahir"
              :class="
                cn(
                  INPUT_CLASS,
                  stamped.tanggalLahir ? 'bg-surface' : 'bg-background',
                  errors.tanggalLahir ? 'border-destructive' : 'border-input',
                )
              "
              :aria-invalid="Boolean(errors.tanggalLahir)"
              :aria-describedby="errors.tanggalLahir ? 'tanggalLahir-error' : undefined"
              :min="oldest"
              :max="today"
              @input="setField('tanggalLahir', $event.target.value)"
            />
            <FieldStamp :show="stamped.tanggalLahir" />
          </div>
          <p
            v-if="errors.tanggalLahir"
            id="tanggalLahir-error"
            class="mt-1.5 text-sm text-destructive"
          >
            {{ errors.tanggalLahir }}
          </p>
        </div>

        <RegistrationSelect
          id="gender"
          ref="genderRef"
          label="Jenis kelamin"
          placeholder="Pilih jenis kelamin"
          :model-value="values.gender"
          :options="GENDER_OPTIONS"
          :error="errors.gender"
          :stamped="stamped.gender"
          @update:model-value="setField('gender', $event)"
        />

        <RegistrationSelect
          id="pendapatan"
          ref="pendapatanRef"
          label="Pendapatan / uang saku per bulan"
          placeholder="Pilih rentang"
          :model-value="values.pendapatan"
          :options="INCOME_OPTIONS"
          :error="errors.pendapatan"
          :stamped="stamped.pendapatan"
          @update:model-value="setField('pendapatan', $event)"
        />

        <RegistrationSelect
          id="paylater"
          ref="paylaterRef"
          :label="PAYLATER_QUESTION"
          placeholder="Pilih jawaban"
          :model-value="values.paylater"
          :options="PAYLATER_OPTIONS"
          :error="errors.paylater"
          :stamped="stamped.paylater"
          @update:model-value="setField('paylater', $event)"
        />

        <div>
          <Button
            type="submit"
            size="lg"
            class="w-full"
            :disabled="loading || !isComplete"
            :aria-busy="loading ? 'true' : undefined"
            aria-describedby="missing-fields"
          >
            <template v-if="loading">
              <Loader2 class="mr-2 size-4 animate-spin" aria-hidden="true" />
              Menyimpan...
            </template>
            <template v-else>Simpan dan lanjut</template>
          </Button>
          <p
            id="missing-fields"
            class="mt-3 min-h-5 text-sm font-semibold text-foreground"
            role="status"
            aria-live="polite"
          >
            <template v-if="!isComplete && !loading">
              Tombol aktif setelah terisi: {{ missingFields.join(', ') }}.
            </template>
          </p>
          <p class="mt-2 text-xs text-muted-foreground">
            Dengan menekan tombol ini, Anda setuju data ini dipakai untuk penelitian.
          </p>
        </div>
      </form>
    </main>
    <PreviewPill v-if="publicStatus?.preview" />
  </div>
</template>
