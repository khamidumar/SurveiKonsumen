export const LIKERT_VALUES = [1, 2, 3, 4, 5, 6];

export const DEFAULT_LIKERT_LABELS = {
  1: 'Sangat tidak setuju',
  2: 'Tidak setuju',
  3: 'Agak tidak setuju',
  4: 'Agak setuju',
  5: 'Setuju',
  6: 'Sangat setuju',
};

/** Label kustom soal bila ada, selain itu label bawaan. */
export function likertLabel(labels, value) {
  const key = String(value);
  return labels?.[key] || DEFAULT_LIKERT_LABELS[key] || key;
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
