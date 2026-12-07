<script setup>
import { useQueryClient } from '@tanstack/vue-query';
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { getSurveyQuestions, submitSurvey } from '@/api/survey.js';
import QuestionCard from '@/components/survey/QuestionCard.vue';
import { Button } from '@/components/ui/button';
import { useAnswerAutosave } from '@/composables/useAnswerAutosave.js';
import { prefersReducedMotion } from '@/lib/likert.js';

const router = useRouter();
const queryClient = useQueryClient();
const loading = ref(true);
const loadError = ref(null);
const questions = ref([]);
const answers = reactive({});
const missingIds = ref(new Set());
const submitting = ref(false);
const toast = ref(null);
const shakeId = ref(null);

const { states: saveStates, save } = useAnswerAutosave({
  onForbidden: (nextRoute) => router.replace(nextRoute),
});

const total = computed(() => questions.value.length);
const answeredCount = computed(
  () => questions.value.filter((q) => answers[q.id] !== undefined).length,
);
const progressPct = computed(() =>
  total.value > 0 ? Math.round((answeredCount.value / total.value) * 100) : 0,
);
const currentNumber = computed(() =>
  Math.min(answeredCount.value + (answeredCount.value < total.value ? 1 : 0), total.value),
);

/** Error status dari server: 401 → beranda, 403 → halaman tahap yang benar. */
function redirectForStatus(error) {
  if (error.status === 401) {
    router.replace('/');
    return true;
  }
  if (error.status === 403 && error.details?.nextRoute) {
    router.replace(error.details.nextRoute);
    return true;
  }
  return false;
}

onMounted(async () => {
  try {
    const data = await getSurveyQuestions();
    questions.value = data.questions;
    Object.assign(answers, data.answers ?? {});
  } catch (error) {
    if (redirectForStatus(error)) return;
    loadError.value =
      error.code === 'NETWORK_ERROR'
        ? 'Gagal memuat soal. Coba muat ulang halaman.'
        : (error.message ?? 'Gagal memuat soal.');
  } finally {
    loading.value = false;
  }
});

function scrollToQuestion(questionId) {
  const el = document.querySelector(`[data-question-id="${questionId}"]`);
  el?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
}

function onSelect(questionId, value) {
  const index = questions.value.findIndex((q) => q.id === questionId);
  // Soal kosong berikutnya dihitung sebelum jawaban ini masuk ke state.
  const nextEmpty = questions.value.find((q, i) => i > index && answers[q.id] === undefined);

  answers[questionId] = value;
  if (missingIds.value.has(questionId)) {
    const next = new Set(missingIds.value);
    next.delete(questionId);
    missingIds.value = next;
  }
  save(questionId, value);

  if (nextEmpty && !prefersReducedMotion()) {
    setTimeout(() => scrollToQuestion(nextEmpty.id), 220);
  }
}

async function onSubmit() {
  submitting.value = true;
  toast.value = null;
  try {
    const data = await submitSurvey();
    queryClient.removeQueries({ queryKey: ['me'] });
    await router.push(data?.nextRoute ?? '/belanja');
  } catch (error) {
    if (error.status === 422 && error.code === 'INCOMPLETE_SURVEY') {
      const missing = error.details?.missingQuestionIds ?? [];
      missingIds.value = new Set(missing);
      toast.value = `Masih ada ${error.details?.missingCount ?? missing.length} soal yang belum diisi.`;
      const first = questions.value.find((q) => missingIds.value.has(q.id));
      if (first) {
        shakeId.value = first.id;
        await nextTick();
        scrollToQuestion(first.id);
        setTimeout(() => {
          shakeId.value = null;
        }, 600);
      }
      submitting.value = false;
      return;
    }
    if (redirectForStatus(error)) return;
    toast.value =
      error.code === 'NETWORK_ERROR'
        ? 'Terjadi kesalahan jaringan. Coba lagi.'
        : (error.message ?? 'Gagal mengirim jawaban. Coba lagi.');
    submitting.value = false;
  }
}
</script>

<template>
  <main class="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6 sm:py-8">
    <div class="space-y-2">
      <p class="text-sm font-medium text-primary">Langkah 2 dari 3</p>
      <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Survei</h1>
      <p class="text-sm text-muted-foreground">
        Pilih jawaban yang paling sesuai. Jawaban Anda tersimpan otomatis.
      </p>
    </div>

    <p v-if="loading" class="text-sm text-muted-foreground" role="status">Memuat soal...</p>

    <div
      v-else-if="loadError"
      class="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
      role="alert"
    >
      {{ loadError }}
    </div>

    <div v-else class="space-y-6">
      <div
        class="sticky top-[57px] z-10 -mx-4 border-b bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/85"
      >
        <div class="flex items-center justify-between gap-3 text-sm">
          <p class="font-medium" aria-live="polite">Soal {{ currentNumber }} dari {{ total }}</p>
          <p class="text-muted-foreground">{{ answeredCount }}/{{ total }} terjawab</p>
        </div>
        <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div
            class="h-full rounded-full bg-primary transition-[width] duration-300"
            :style="{ width: `${progressPct}%` }"
          />
        </div>
        <div class="sr-only" aria-live="polite">
          {{ answeredCount }} dari {{ total }} soal terjawab
        </div>
      </div>

      <div
        v-if="toast"
        class="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
        role="alert"
        aria-live="assertive"
      >
        {{ toast }}
      </div>

      <p
        v-if="total === 0"
        class="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground"
      >
        Belum ada soal yang aktif.
      </p>

      <div class="space-y-4">
        <QuestionCard
          v-for="q in questions"
          :key="q.id"
          :question="q"
          :value="answers[q.id]"
          :missing="missingIds.has(q.id)"
          :shaking="shakeId === q.id"
          :save-state="saveStates[q.id]"
          @select="onSelect(q.id, $event)"
        />
      </div>

      <div
        class="sticky bottom-0 -mx-4 border-t bg-background/95 px-4 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/85"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-sm text-muted-foreground">
            {{
              answeredCount === total && total > 0
                ? 'Semua soal sudah terjawab.'
                : `Masih ada ${Math.max(0, total - answeredCount)} soal yang belum diisi.`
            }}
          </p>
          <Button
            type="button"
            size="lg"
            class="min-h-11 w-full sm:w-auto"
            :disabled="submitting || total === 0"
            @click="onSubmit"
          >
            {{ submitting ? 'Mengirim...' : 'Lanjut ke simulasi belanja' }}
          </Button>
        </div>
      </div>
    </div>
  </main>
</template>
