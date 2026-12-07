import { shuffleWithSeed } from './prng.js';

/** Pindahkan attention check dari posisi pertama/terakhir ke posisi tengah (FR-S-08). */
export function ensureAttentionNotEdge(items) {
  if (items.length <= 2) return items;
  const first = items[0];
  const last = items[items.length - 1];
  if (!first.isAttentionCheck && !last.isAttentionCheck) return items;
  const middleIndex = items.findIndex(
    (q, idx) => idx > 0 && idx < items.length - 1 && !q.isAttentionCheck,
  );
  if (middleIndex === -1) return items;
  const arr = [...items];
  if (arr[0].isAttentionCheck) [arr[0], arr[middleIndex]] = [arr[middleIndex], arr[0]];
  const lastIdx = arr.length - 1;
  if (arr[lastIdx].isAttentionCheck) {
    const mid2 = arr.findIndex((q, idx) => idx > 0 && idx < lastIdx && !q.isAttentionCheck);
    if (mid2 !== -1) [arr[lastIdx], arr[mid2]] = [arr[mid2], arr[lastIdx]];
  }
  return arr;
}

/** Urutan awal soal untuk responden yang belum punya urutan beku. */
export function initialQuestionOrder(activeQuestions, { randomize, seed }) {
  if (!randomize) return activeQuestions.map((q) => q.id);
  return ensureAttentionNotEdge(shuffleWithSeed(activeQuestions, seed)).map((q) => q.id);
}

/**
 * Set soal responden (DECISIONS 2026-12-06 "freeze"): bila `frozenIds` ada, hanya ID beku
 * yang masih ada di `byId` (belum dihapus). Bila belum beku, urutan awal + soal aktif yang
 * kodenya belum terwakili.
 */
export function resolveQuestionSet({ frozenIds, initialIds, activeQuestions, byId }) {
  if (frozenIds && frozenIds.length > 0) return frozenIds.filter((id) => byId.has(id));
  const ids = initialIds.filter((id) => byId.has(id));
  const codes = new Set(ids.map((id) => byId.get(id).code));
  for (const q of activeQuestions) {
    if (!codes.has(q.code)) {
      ids.push(q.id);
      codes.add(q.code);
    }
  }
  return ids;
}

/** Attention check lulus bila semua dijawab = expectedValue; null bila tidak ada. */
export function evaluateAttention(questions, answerByQ) {
  const checks = questions.filter((q) => q.isAttentionCheck);
  if (checks.length === 0) return null;
  return checks.every((q) => q.expectedValue !== null && answerByQ.get(q.id) === q.expectedValue);
}
