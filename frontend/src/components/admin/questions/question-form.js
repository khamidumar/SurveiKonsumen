export const DEFAULT_LABEL_1 = 'Sangat tidak setuju';
export const DEFAULT_LABEL_6 = 'Sangat setuju';

export function emptyQuestionForm(nextOrder) {
  return {
    code: '',
    text: '',
    order: nextOrder,
    isReverseCoded: false,
    isAttentionCheck: false,
    expectedValue: '',
    isActive: true,
    label1: DEFAULT_LABEL_1,
    label6: DEFAULT_LABEL_6,
  };
}

export function formFromQuestion(q) {
  const labels = q.labels ?? {};
  return {
    code: q.code,
    text: q.text,
    order: q.order,
    isReverseCoded: q.isReverseCoded,
    isAttentionCheck: q.isAttentionCheck,
    expectedValue: q.expectedValue?.toString() ?? '',
    isActive: q.isActive,
    label1: labels['1'] ?? DEFAULT_LABEL_1,
    label6: labels['6'] ?? DEFAULT_LABEL_6,
  };
}

/** Payload API (sama dengan form lama: kode hanya saat membuat, label 1 & 6 opsional). */
export function questionPayload(form, { editing }) {
  const labels = {};
  if (form.label1.trim()) labels['1'] = form.label1.trim();
  if (form.label6.trim()) labels['6'] = form.label6.trim();
  return {
    ...(editing ? {} : { code: form.code.trim() }),
    text: form.text.trim(),
    order: Number(form.order),
    isReverseCoded: form.isReverseCoded,
    isAttentionCheck: form.isAttentionCheck,
    expectedValue: form.isAttentionCheck && form.expectedValue ? Number(form.expectedValue) : null,
    isActive: form.isActive,
    labels,
  };
}

/** Pindahkan elemen `from` ke posisi `to` dan nomori ulang `order` mulai 1. */
export function moveItem(list, from, to) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next.map((q, i) => ({ ...q, order: i + 1 }));
}
