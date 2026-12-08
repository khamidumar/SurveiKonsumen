import { CHOICE_MIN_OPTIONS } from '@survei/shared/constants.js';

export const DEFAULT_LABEL_1 = 'Sangat tidak setuju';
export const DEFAULT_LABEL_6 = 'Sangat setuju';
export const MAX_OPTIONS = 6;

export function emptyQuestionForm(nextOrder) {
  return {
    code: '',
    type: 'LIKERT',
    section: '',
    text: '',
    order: nextOrder,
    isReverseCoded: false,
    isAttentionCheck: false,
    expectedValue: '',
    isActive: true,
    label1: DEFAULT_LABEL_1,
    label6: DEFAULT_LABEL_6,
    otherLabels: {},
    options: ['', ''],
    otherOption: '',
    imageAlt: '',
  };
}

export function formFromQuestion(q) {
  const labels = q.labels ?? {};
  const otherLabels = Object.fromEntries(
    Object.entries(labels).filter(([key]) => key !== '1' && key !== '6'),
  );
  const isChoice = q.type === 'CHOICE';
  return {
    code: q.code,
    type: isChoice ? 'CHOICE' : 'LIKERT',
    section: q.section ?? '',
    text: q.text,
    order: q.order,
    isReverseCoded: q.isReverseCoded,
    isAttentionCheck: q.isAttentionCheck,
    expectedValue: q.expectedValue?.toString() ?? '',
    isActive: q.isActive,
    label1: labels['1'] ?? DEFAULT_LABEL_1,
    label6: labels['6'] ?? DEFAULT_LABEL_6,
    otherLabels,
    options: isChoice && Array.isArray(q.options) ? [...q.options] : ['', ''],
    otherOption: isChoice && q.otherOption ? String(q.otherOption) : '',
    imageAlt: q.imageAlt ?? '',
  };
}

function likertFields(form) {
  // Label 2–5 tidak diedit di form ini, tetapi tetap dikirim agar tidak hilang.
  const labels = { ...form.otherLabels };
  if (form.label1.trim()) labels['1'] = form.label1.trim();
  if (form.label6.trim()) labels['6'] = form.label6.trim();
  return {
    type: 'LIKERT',
    isReverseCoded: form.isReverseCoded,
    isAttentionCheck: form.isAttentionCheck,
    expectedValue: form.isAttentionCheck && form.expectedValue ? Number(form.expectedValue) : null,
    labels,
  };
}

function choiceFields(form) {
  return {
    type: 'CHOICE',
    isReverseCoded: false,
    isAttentionCheck: false,
    expectedValue: null,
    options: form.options.map((o) => o.trim()),
    otherOption: form.otherOption ? Number(form.otherOption) : null,
  };
}

/** Payload API: kode hanya saat membuat; label hanya untuk Likert, opsi hanya untuk pilihan. */
export function questionPayload(form, { editing }) {
  return {
    ...(editing ? {} : { code: form.code.trim() }),
    section: form.section.trim() || null,
    text: form.text.trim(),
    order: Number(form.order),
    isActive: form.isActive,
    imageAlt: form.imageAlt.trim() || null,
    ...(form.type === 'CHOICE' ? choiceFields(form) : likertFields(form)),
  };
}

/** Pesan validasi klien untuk opsi pilihan ganda (server tetap memvalidasi ulang). */
export function choiceError(form) {
  if (form.type !== 'CHOICE') return null;
  const filled = form.options.filter((o) => o.trim());
  if (filled.length < CHOICE_MIN_OPTIONS) return 'Isi minimal 2 opsi jawaban.';
  if (filled.length !== form.options.length) return 'Hapus opsi yang masih kosong.';
  return null;
}

export function addOption(form) {
  if (form.options.length < MAX_OPTIONS) form.options.push('');
}

/** Hapus opsi ke-`index`; nomor opsi "lain" ikut bergeser atau dikosongkan. */
export function removeOption(form, index) {
  if (form.options.length <= CHOICE_MIN_OPTIONS) return;
  form.options.splice(index, 1);
  const other = Number(form.otherOption);
  if (!other) return;
  if (other === index + 1) form.otherOption = '';
  else if (other > index + 1) form.otherOption = String(other - 1);
}

/** Pindahkan elemen `from` ke posisi `to` dan nomori ulang `order` mulai 1. */
export function moveItem(list, from, to) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next.map((q, i) => ({ ...q, order: i + 1 }));
}
