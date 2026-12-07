<script setup>
import { Check, Copy, Loader2 } from '@lucide/vue';
import { useQueryClient } from '@tanstack/vue-query';
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { registerRespondent } from '@/api/respondent.js';
import { Button } from '@/components/ui/button';
import { useClipboardCopy } from '@/composables/useClipboardCopy.js';
import {
  clearDraft,
  EMPTY_DRAFT,
  isRegistrationComplete,
  readDraft,
  validateRegistration,
  writeDraft,
} from '@/lib/registration-draft.js';
import { cn } from '@/lib/utils.js';

const FIELD_ORDER = ['nama', 'tanggalLahir', 'gender'];
const INPUT_CLASS =
  'flex min-h-11 w-full rounded-xl border bg-background px-3 py-2 text-base shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

const router = useRouter();
const queryClient = useQueryClient();
const values = reactive({ ...EMPTY_DRAFT });
const errors = reactive({});
const submitError = ref(null);
const loading = ref(false);
const resumeCode = ref(null);
const { copied, copy } = useClipboardCopy();
const today = new Date().toISOString().slice(0, 10);

const fieldRefs = { nama: ref(null), tanggalLahir: ref(null), gender: ref(null) };
const namaRef = fieldRefs.nama;
const tanggalRef = fieldRefs.tanggalLahir;
const genderMaleRef = fieldRefs.gender;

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

function genderClass(value) {
  return cn(
    'flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-base shadow-sm transition-colors',
    values.gender === value
      ? 'border-primary bg-primary/5 ring-2 ring-ring'
      : 'border-input bg-background',
    errors.gender && 'border-destructive',
  );
}

async function onSubmit() {
  submitError.value = null;
  const next = validateRegistration(values);
  for (const key of FIELD_ORDER) delete errors[key];
  Object.assign(errors, next);
  const first = FIELD_ORDER.find((key) => next[key]);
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
  <main class="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center gap-6 px-5 py-10">
    <div class="space-y-2">
      <p class="text-sm font-medium text-primary">Langkah 1 dari 3</p>
      <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Data diri</h1>
      <p class="text-sm text-muted-foreground">
        Isi data singkat dulu ya. Nanti Anda akan dapat kode untuk melanjutkan kalau perlu.
      </p>
    </div>

    <div v-if="resumeCode" class="space-y-5">
      <div
        class="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950"
        role="status"
        aria-live="polite"
      >
        <p class="font-semibold">Pendaftaran berhasil</p>
        <p class="mt-1 text-sm text-emerald-900">
          Simpan kode lanjut ini kalau ingin melanjutkan di perangkat lain.
        </p>
        <div class="mt-4 flex items-center gap-2">
          <p
            class="flex-1 rounded-xl bg-white px-4 py-3 font-mono text-lg font-semibold tracking-widest text-emerald-950"
          >
            {{ resumeCode }}
          </p>
          <Button
            type="button"
            variant="outline"
            size="icon"
            class="size-11 shrink-0"
            aria-label="Salin kode lanjut"
            @click="copy(resumeCode)"
          >
            <Check v-if="copied" class="size-4" />
            <Copy v-else class="size-4" />
          </Button>
        </div>
        <p class="mt-2 text-xs text-emerald-800" aria-live="polite">
          {{ copied ? 'Kode disalin.' : 'Tekan tombol salin untuk menyalin kode.' }}
        </p>
      </div>

      <Button size="lg" class="min-h-11 w-full" @click="router.push('/survei')">
        Lanjut ke survei
      </Button>
    </div>

    <form v-else class="space-y-5" novalidate @submit.prevent="onSubmit">
      <div
        v-if="submitError"
        class="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        role="alert"
      >
        {{ submitError }}
      </div>

      <div class="space-y-2">
        <label for="nama" class="text-sm font-medium">
          Nama lengkap <span class="text-destructive">*</span>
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
          placeholder="Contoh: Siti Rahma"
          :aria-invalid="Boolean(errors.nama)"
          :aria-describedby="errors.nama ? 'nama-error' : undefined"
          @input="setField('nama', $event.target.value)"
        />
        <p v-if="errors.nama" id="nama-error" class="text-sm text-destructive">
          {{ errors.nama }}
        </p>
      </div>

      <div class="space-y-2">
        <label for="tanggalLahir" class="text-sm font-medium">
          Tanggal lahir <span class="text-destructive">*</span>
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
        <p v-if="errors.tanggalLahir" id="tanggalLahir-error" class="text-sm text-destructive">
          {{ errors.tanggalLahir }}
        </p>
      </div>

      <fieldset class="space-y-3">
        <legend class="text-sm font-medium">
          Jenis kelamin <span class="text-destructive">*</span>
        </legend>
        <div class="grid grid-cols-2 gap-3">
          <label :class="genderClass('LAKI_LAKI')">
            <input
              ref="genderMaleRef"
              type="radio"
              name="gender"
              value="LAKI_LAKI"
              :checked="values.gender === 'LAKI_LAKI'"
              class="size-4 accent-primary"
              @change="setField('gender', 'LAKI_LAKI')"
            />
            <span>Laki-laki</span>
          </label>
          <label :class="genderClass('PEREMPUAN')">
            <input
              type="radio"
              name="gender"
              value="PEREMPUAN"
              :checked="values.gender === 'PEREMPUAN'"
              class="size-4 accent-primary"
              @change="setField('gender', 'PEREMPUAN')"
            />
            <span>Perempuan</span>
          </label>
        </div>
        <p v-if="errors.gender" class="text-sm text-destructive">{{ errors.gender }}</p>
      </fieldset>

      <Button type="submit" size="lg" class="min-h-11 w-full" :disabled="loading || !isComplete">
        <template v-if="loading">
          <Loader2 class="mr-2 size-4 animate-spin" />
          Menyimpan...
        </template>
        <template v-else>Lanjut ke survei</template>
      </Button>

      <p class="text-xs text-muted-foreground">
        Dengan menekan lanjut, Anda setuju data ini digunakan untuk keperluan penelitian.
      </p>
    </form>
  </main>
</template>
