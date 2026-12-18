<script setup>
import { isOtherSelected } from '@survei/shared/survey-pages.js';
import { useQuery, useQueryClient } from '@tanstack/vue-query';
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { getMe } from '@/api/respondent.js';
import { getSurveyQuestions, submitSurvey } from '@/api/survey.js';
import ErrorState from '@/components/common/ErrorState.vue';
import StampOverlay from '@/components/respondent/StampOverlay.vue';
import QuestionCard from '@/components/survey/QuestionCard.vue';
import SurveyPager from '@/components/survey/SurveyPager.vue';
import SurveyProgress from '@/components/survey/SurveyProgress.vue';
import { useAnswerAutosave } from '@/composables/useAnswerAutosave.js';
import { useSurveyPages } from '@/composables/useSurveyPages.js';
import { useSurveyStamp } from '@/composables/useSurveyStamp.js';
import { prefersReducedMotion } from '@/lib/likert.js';

const OTHER_TEXT_DEBOUNCE_MS = 600;

const router = useRouter();
const queryClient = useQueryClient();
// Guard router sudah memuat ['me']; hanya membaca cache untuk sapaan.
const { data: me } = useQuery({ queryKey: ['me'], queryFn: getMe });
const firstName = computed(() => me.value?.respondent.nama.split(' ')[0] ?? '');
const loading = ref(true);
const loadError = ref(null);
const questions = ref([]);
const pagination = ref({ mode: 'SECTION', perPage: 10 });
const answers = reactive({});
const missingIds = ref(new Set());
const submitting = ref(false);
const toast = ref(null);
const shakeId = ref(null);
const pageHeading = ref(null);
const textTimers = {};
let advanceTimer = null;

const {
  states: saveStates,
  save,
  settle,
} = useAnswerAutosave({
  onForbidden: (nextRoute) => router.replace(nextRoute),
});
const survey = useSurveyPages(questions, pagination, answers);
const { stamp, dismiss, pageFinished, submitted } = useSurveyStamp();

/** Error status dari server: 401 → halaman sesi berakhir, 403 → halaman tahap yang benar. */
function redirectForStatus(error) {
  if (error.status === 401) {
    router.replace('/sesi-berakhir');
    return true;
  }
  if (error.status === 403 && error.details?.nextRoute) {
    router.replace(error.details.nextRoute);
    return true;
  }
  return false;
}

async function loadQuestions() {
  loading.value = true;
  loadError.value = null;
  try {
    const data = await getSurveyQuestions();
    questions.value = data.questions;
    if (data.pagination) pagination.value = data.pagination;
    Object.assign(answers, data.answers ?? {});
    survey.restore();
  } catch (error) {
    if (redirectForStatus(error)) return;
    loadError.value =
      error.code === 'NETWORK_ERROR'
        ? 'Soal gagal dimuat karena koneksi terputus. Jawaban yang sudah tersimpan tidak hilang.'
        : (error.message ?? 'Soal gagal dimuat. Coba lagi sebentar.');
  } finally {
    loading.value = false;
  }
}

onMounted(loadQuestions);

onBeforeUnmount(() => {
  Object.values(textTimers).forEach(clearTimeout);
  clearTimeout(advanceTimer);
});

function clearMissing(questionId) {
  if (!missingIds.value.has(questionId)) return;
  const next = new Set(missingIds.value);
  next.delete(questionId);
  missingIds.value = next;
}

/** Gulir ke soal lalu fokus kontrolnya (isian "lain" bila itu yang kosong). */
function focusQuestion(questionId) {
  // Gulir otomatis yang masih tertunda tidak boleh menimpa lompatan eksplisit ini.
  clearTimeout(advanceTimer);
  const el = document.querySelector(`[data-question-id="${questionId}"]`);
  if (!el) return;
  el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
  const target =
    el.querySelector('[data-other-text]') ?? el.querySelector('[role="radio"][tabindex="0"]');
  target?.focus({ preventScroll: true });
}

function onSelect(question, value) {
  const list = survey.pageQuestions.value;
  const index = list.findIndex((q) => q.id === question.id);
  const nextEmpty = list.find((q, i) => i > index && answers[q.id] === undefined);
  const previous = answers[question.id];
  const answer = { value, otherText: value === previous?.value ? previous.otherText : null };
  answers[question.id] = answer;
  clearTimeout(textTimers[question.id]);
  save(question.id, answer);

  if (isOtherSelected(question, answer)) {
    // Opsi "lain" butuh isian; arahkan ke kolom teks, bukan ke soal berikutnya.
    nextTick(() => focusQuestion(question.id));
    return;
  }
  clearMissing(question.id);
  clearTimeout(advanceTimer);
  if (nextEmpty && !prefersReducedMotion()) {
    advanceTimer = setTimeout(() => {
      document
        .querySelector(`[data-question-id="${nextEmpty.id}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 220);
  }
}

function flushOtherText(questionId) {
  if (!textTimers[questionId]) return;
  clearTimeout(textTimers[questionId]);
  delete textTimers[questionId];
  save(questionId, { ...answers[questionId] });
}

function onOtherText(questionId, text) {
  answers[questionId] = { ...answers[questionId], otherText: text };
  if (text.trim()) clearMissing(questionId);
  clearTimeout(textTimers[questionId]);
  textTimers[questionId] = setTimeout(() => flushOtherText(questionId), OTHER_TEXT_DEBOUNCE_MS);
}

async function showMissing(ids, message) {
  missingIds.value = new Set(ids);
  toast.value = message;
  const first = ids[0];
  if (!first) return;
  shakeId.value = first;
  await nextTick();
  focusQuestion(first);
  setTimeout(() => {
    shakeId.value = null;
  }, 600);
}

/** Halaman lengkap? Bila belum, tandai soal kosong dan fokus ke yang pertama. */
function pageReady() {
  const missing = survey.pageMissing.value.map((q) => q.id);
  if (missing.length === 0) return true;
  showMissing(
    missing,
    missing.length === 1
      ? 'Ada 1 soal di halaman ini yang belum diisi.'
      : `Ada ${missing.length} soal di halaman ini yang belum diisi.`,
  );
  return false;
}

async function changePage(index) {
  clearTimeout(advanceTimer);
  Object.keys(textTimers).forEach(flushOtherText);
  toast.value = null;
  missingIds.value = new Set();
  survey.goTo(index);
  await nextTick();
  window.scrollTo({ top: 0, behavior: 'auto' });
  pageHeading.value?.focus({ preventScroll: true });
}

function onNext() {
  if (!pageReady()) return;
  const from = survey.pageIndex.value;
  // Stempel hanya bila tidak ada jawaban di halaman ini yang gagal tersimpan.
  const failed = survey.pageQuestions.value.some((q) => saveStates[q.id] === 'error');
  changePage(from + 1);
  if (!failed) pageFinished(from, survey.pageCount.value, me.value?.respondent.id ?? '');
}

async function onSubmit() {
  if (!pageReady()) return;
  submitting.value = true;
  toast.value = null;
  Object.keys(textTimers).forEach(flushOtherText);
  const unsaved = await settle();
  if (unsaved.length > 0) {
    submitting.value = false;
    const target = survey.pageOf(unsaved[0]);
    if (target !== -1 && target !== survey.pageIndex.value) await changePage(target);
    toast.value = 'Ada jawaban yang belum tersimpan. Periksa koneksi, lalu tekan tombolnya lagi.';
    return;
  }
  try {
    await submitSurvey();
    queryClient.removeQueries({ queryKey: ['me'] });
    submitted(() => router.push('/simulasi'));
  } catch (error) {
    submitting.value = false;
    if (error.status === 422 && error.code === 'INCOMPLETE_SURVEY') {
      const missing = error.details?.missingQuestionIds ?? [];
      const target = survey.pageOf(missing[0]);
      if (target !== -1 && target !== survey.pageIndex.value) await changePage(target);
      const count = error.details?.missingCount ?? missing.length;
      await showMissing(missing, `Masih ada ${count} soal yang belum diisi.`);
      return;
    }
    if (redirectForStatus(error)) return;
    toast.value =
      error.code === 'NETWORK_ERROR'
        ? 'Jawaban belum terkirim karena koneksi terputus. Coba tekan tombolnya lagi.'
        : (error.message ?? 'Jawaban belum terkirim. Coba tekan tombolnya lagi.');
  }
}
</script>

<template>
  <main class="mx-auto w-full max-w-2xl px-2 pb-8 pt-4 min-[480px]:px-4 min-[480px]:pt-6 sm:px-6">
    <div
      class="stamp-paper flex flex-col max-[479px]:!mr-[5px] max-[479px]:!px-1.5 max-[479px]:!shadow-[5px_5px_0_hsl(var(--stamp-gold))]"
    >
      <div class="max-[479px]:px-1.5">
        <h1 class="stamp-title">
          {{ firstName ? `Halo, ${firstName}` : 'Survei' }}
        </h1>
        <p class="mt-3 text-[0.9375rem] text-muted-foreground">
          Pilih jawaban yang paling sesuai dengan kebiasaan Anda. Jawaban tersimpan otomatis.
        </p>
      </div>

      <SurveyProgress
        v-if="!loading && !loadError && questions.length > 0"
        :page-number="survey.pageIndex.value + 1"
        :page-count="survey.pageCount.value"
        :answered="survey.answeredCount.value"
        :total="questions.length"
      />

      <p v-if="loading" class="mt-6 text-sm text-muted-foreground" role="status">Memuat soal...</p>

      <ErrorState
        v-else-if="loadError"
        class="mt-6 border-[3px] border-destructive p-4 text-sm"
        title="Soal belum bisa dimuat"
        :message="loadError"
        @retry="loadQuestions"
      />

      <p
        v-else-if="questions.length === 0"
        class="mt-6 border-[3px] border-dashed p-6 text-center text-sm text-muted-foreground"
      >
        Belum ada soal yang aktif. Hubungi penyelenggara survei.
      </p>

      <template v-else>
        <!-- Judul bagian sengaja tidak ditampilkan (PRD v1.12 FR-S-01). Heading tak terlihat ini
           jadi target fokus setelah ganti halaman: pengguna keyboard/pembaca layar mulai dari soal
           pertama; nomor halaman sudah diumumkan oleh aria-live di SurveyProgress. -->
        <h2 ref="pageHeading" tabindex="-1" class="sr-only">Soal di halaman ini</h2>

        <div
          v-if="toast"
          class="mt-4 border-[3px] border-destructive p-3 text-sm font-semibold text-destructive"
          role="alert"
        >
          {{ toast }}
        </div>

        <div class="mt-4 space-y-3">
          <QuestionCard
            v-for="q in survey.pageQuestions.value"
            :key="q.id"
            :question="q"
            :answer="answers[q.id]"
            :missing="missingIds.has(q.id)"
            :shaking="shakeId === q.id"
            :save-state="saveStates[q.id]"
            @select="onSelect(q, $event)"
            @other-text="onOtherText(q.id, $event)"
            @other-blur="flushOtherText(q.id)"
          />
        </div>

        <SurveyPager
          :can-go-back="survey.pageIndex.value > 0"
          :is-last="survey.isLastPage.value"
          :submitting="submitting"
          @back="changePage(survey.pageIndex.value - 1)"
          @next="onNext"
          @submit="onSubmit"
        />
      </template>
    </div>
    <StampOverlay v-if="stamp" :key="stamp.word" v-bind="stamp" @done="dismiss" />
  </main>
</template>
