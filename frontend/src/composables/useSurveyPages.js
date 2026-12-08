import {
  buildPages,
  firstIncompleteOnPage,
  firstIncompletePageIndex,
  isAnswerComplete,
} from '@survei/shared/survey-pages.js';
import { computed, ref } from 'vue';

import { readSurveyPage, resolveStartPage, writeSurveyPage } from '@/lib/survey-page-store.js';

/**
 * Status halaman survei (PRD v1.9 §5.3): susunan halaman dari `buildPages` bersama server,
 * halaman aktif yang bertahan saat refresh, dan progres per halaman/total.
 */
export function useSurveyPages(questions, pagination, answers) {
  const pageIndex = ref(0);
  const byId = computed(() => new Map(questions.value.map((q) => [q.id, q])));
  const pages = computed(() => buildPages(questions.value, pagination.value));
  const pageCount = computed(() => pages.value.length);
  const currentPage = computed(() => pages.value[pageIndex.value] ?? null);
  const pageQuestions = computed(() =>
    (currentPage.value?.questionIds ?? []).map((id) => byId.value.get(id)),
  );
  const isLastPage = computed(() => pageIndex.value >= pageCount.value - 1);
  const answeredCount = computed(
    () => questions.value.filter((q) => isAnswerComplete(q, answers[q.id])).length,
  );
  const pageMissing = computed(() =>
    pageQuestions.value.filter((q) => !isAnswerComplete(q, answers[q.id])),
  );
  // Kunci: urutan soal beku milik responden ini, sehingga halaman responden lain diabaikan.
  const storeKey = computed(() => {
    const list = questions.value;
    return list.length ? `${list[0].id}:${list[list.length - 1].id}:${list.length}` : '';
  });

  function restore() {
    const firstIncomplete = firstIncompletePageIndex(pages.value, byId.value, answers);
    pageIndex.value = resolveStartPage(readSurveyPage(storeKey.value), firstIncomplete);
  }

  function goTo(index) {
    pageIndex.value = Math.max(0, Math.min(index, pageCount.value - 1));
    writeSurveyPage(storeKey.value, pageIndex.value);
  }

  const pageOf = (questionId) => pages.value.findIndex((p) => p.questionIds.includes(questionId));
  const firstMissingOnPage = () => firstIncompleteOnPage(currentPage.value, byId.value, answers);

  return {
    pageIndex,
    pageCount,
    pageQuestions,
    isLastPage,
    answeredCount,
    pageMissing,
    restore,
    goTo,
    pageOf,
    firstMissingOnPage,
  };
}
