<script setup>
import { Check, Copy, Loader2 } from '@lucide/vue';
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
import PreviewPill from '@/components/respondent/PreviewPill.vue';
import RegistrationSelect from '@/components/respondent/RegistrationSelect.vue';
import StepRail from '@/components/respondent/StepRail.vue';
import { Button } from '@/components/ui/button';
import { useClipboardCopy } from '@/composables/useClipboardCopy.js';
import {
  clearDraft,
  EMPTY_DRAFT,
  isRegistrationComplete,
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
  'flex min-h-12 w-full rounded-md border bg-background px-3.5 py-2 text-base focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

const router = useRouter();
const queryClient = useQueryClient();
// Guard /mulai sudah memuat status; di sini hanya membaca cache untuk penanda pratinjau.
const { data: publicStatus } = useQuery({ queryKey: ['public-status'], queryFn: getPublicStatus });
const values = reactive({ ...EMPTY_DRAFT });
const errors = reactive({});
const submitError = ref(null);
const loading = ref(false);
const resumeCode = ref(null);
const { copied, copy } = useClipboardCopy();
const today = new Date().toISOString().slice(0, 10);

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
    const data = await registerRespondent({
      nama: values.nama.trim(),
      tanggalLahir: values.tanggalLahir,
      gender: values.gender,
      pendapatan: values.pendapatan,
      paylater: values.paylater,
    });
    clearDraft();
    queryClient.removeQueries({ queryKey: ['me'] });
    resumeCode.value = data.resumeCode;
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
  }
}
</script>

<template>
  <div class="min-h-dvh bg-surface">
    <header class="h-14 border-b bg-background">
      <div class="mx-auto flex h-full w-full max-w-lg items-center gap-2.5 px-4">
        <BrandLogo img-class="size-7" />
        <StepRail :current="1" />
      </div>
    </header>

    <main class="mx-auto w-full max-w-lg px-4 pb-10 pt-6">
      <h1 class="text-2xl font-bold tracking-tight">Data diri</h1>
      <p class="mt-1 text-[0.9375rem] text-muted-foreground">
        Isi sebentar saja. Setelah ini Anda dapat kode untuk melanjutkan kalau terputus.
      </p>

      <section
        v-if="resumeCode"
        class="mt-5 rounded-lg border bg-card p-4 sm:p-6"
        aria-labelledby="resume-title"
      >
        <p
          class="mb-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-700"
          role="status"
          aria-live="polite"
        >
          <Check class="size-4" :stroke-width="2.5" aria-hidden="true" />
          Data tersimpan
        </p>
        <h2 id="resume-title" class="text-[1.0625rem] font-semibold">Simpan kode lanjut Anda</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Pakai kode ini kalau ingin melanjutkan dari perangkat lain atau setelah halaman tertutup.
        </p>
        <div class="mt-4 flex items-center gap-2">
          <p
            class="flex min-h-12 flex-1 select-all items-center rounded-md border border-dashed border-input bg-surface px-4 font-mono text-xl font-semibold tracking-[0.12em]"
          >
            {{ resumeCode }}
          </p>
          <Button
            type="button"
            variant="outline"
            size="icon"
            class="size-12 shrink-0"
            aria-label="Salin kode lanjut"
            @click="copy(resumeCode)"
          >
            <Check v-if="copied" class="size-4" />
            <Copy v-else class="size-4" />
          </Button>
        </div>
        <p class="mt-2 min-h-5 text-xs text-muted-foreground" aria-live="polite">
          {{ copied ? 'Kode disalin.' : '' }}
        </p>
        <Button size="lg" class="mt-3 w-full" @click="router.push('/petunjuk')">
          Lanjut ke survei
        </Button>
      </section>

      <form
        v-else
        class="mt-5 space-y-5 rounded-lg border bg-card p-4 sm:p-6"
        novalidate
        @submit.prevent="onSubmit"
      >
        <div
          v-if="submitError"
          class="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {{ submitError }}
        </div>

        <div>
          <label for="nama" class="mb-1.5 block text-sm font-semibold">
            Nama lengkap <span class="text-destructive" aria-hidden="true">*</span>
          </label>
          <input
            id="nama"
            ref="namaRef"
            name="nama"
            type="text"
            autocomplete="name"
            required
            :value="values.nama"
            :class="cn(INPUT_CLASS, errors.nama ? 'border-destructive' : 'border-input')"
            placeholder="Nama Anda"
            :aria-invalid="Boolean(errors.nama)"
            :aria-describedby="errors.nama ? 'nama-error' : undefined"
            @input="setField('nama', $event.target.value)"
          />
          <p v-if="errors.nama" id="nama-error" class="mt-1.5 text-sm text-destructive">
            {{ errors.nama }}
          </p>
        </div>

        <div>
          <label for="tanggalLahir" class="mb-1.5 block text-sm font-semibold">
            Tanggal lahir <span class="text-destructive" aria-hidden="true">*</span>
          </label>
          <input
            id="tanggalLahir"
            ref="tanggalRef"
            name="tanggalLahir"
            type="date"
            required
            :value="values.tanggalLahir"
            :class="cn(INPUT_CLASS, errors.tanggalLahir ? 'border-destructive' : 'border-input')"
            :aria-invalid="Boolean(errors.tanggalLahir)"
            :aria-describedby="errors.tanggalLahir ? 'tanggalLahir-error' : undefined"
            :max="today"
            @input="setField('tanggalLahir', $event.target.value)"
          />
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
          @update:model-value="setField('paylater', $event)"
        />

        <div>
          <Button type="submit" size="lg" class="w-full" :disabled="loading || !isComplete">
            <template v-if="loading">
              <Loader2 class="mr-2 size-4 animate-spin" />
              Menyimpan...
            </template>
            <template v-else>Simpan dan lanjut</template>
          </Button>
          <p class="mt-3 text-xs text-muted-foreground">
            Dengan menekan tombol ini, Anda setuju data ini dipakai untuk penelitian.
          </p>
        </div>
      </form>
    </main>
    <PreviewPill v-if="publicStatus?.preview" />
  </div>
</template>
