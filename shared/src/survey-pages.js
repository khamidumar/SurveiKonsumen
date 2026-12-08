/**
 * Logika halaman survei bersama server dan klien (PRD v1.9 §5.3). Fungsi murni tanpa I/O.
 *
 * Bentuk soal minimal: `{ id, type, section, otherOption }`.
 * Bentuk jawaban: `{ value, otherText }` (atau undefined bila belum dijawab).
 */

/** Opsi "lain" dipilih pada soal pilihan ganda yang punya opsi "lain". */
export function isOtherSelected(question, answer) {
  return (
    question?.type === 'CHOICE' &&
    Number.isInteger(question.otherOption) &&
    answer?.value === question.otherOption
  );
}

/**
 * Jawaban dianggap lengkap bila ada nilainya, dan, bila opsi "lain" yang dipilih,
 * teks isiannya tidak kosong. Dipakai untuk progres, tombol Lanjut, dan submit.
 */
export function isAnswerComplete(question, answer) {
  if (!answer || !Number.isInteger(answer.value)) return false;
  if (isOtherSelected(question, answer)) {
    return typeof answer.otherText === 'string' && answer.otherText.trim().length > 0;
  }
  return true;
}

/** Bagi `n` soal menjadi potongan sebanyak mungkin yang rata, masing-masing ≤ `perPage`. */
function evenChunks(items, perPage) {
  const count = Math.ceil(items.length / perPage);
  const base = Math.floor(items.length / count);
  const extra = items.length % count;
  const chunks = [];
  let start = 0;
  for (let i = 0; i < count; i += 1) {
    const size = base + (i < extra ? 1 : 0);
    chunks.push(items.slice(start, start + size));
    start += size;
  }
  return chunks;
}

/** Kelompok berurutan dengan `section` yang sama (urutan soal tidak diubah). */
function sectionRuns(questions) {
  const runs = [];
  for (const q of questions) {
    const section = q.section ?? null;
    const last = runs[runs.length - 1];
    if (last && last.section === section) last.items.push(q);
    else runs.push({ section, items: [q] });
  }
  return runs;
}

/**
 * Susun halaman survei.
 * - `SECTION`: satu bagian = satu halaman; bagian lebih dari `perPage` dipecah rata
 *   (15 soal, N = 10 → 8 + 7). Soal tanpa bagian dikelompokkan berurutan seperti satu bagian.
 * - `FIXED`: potong tiap `perPage` soal tanpa melihat bagian.
 * Hasil: `[{ index, questionIds }]` (index mulai 0). Daftar kosong → [].
 */
export function buildPages(questions, { mode = 'SECTION', perPage = 10 } = {}) {
  if (!Array.isArray(questions) || questions.length === 0) return [];
  const size = Number.isInteger(perPage) && perPage > 0 ? perPage : 10;
  const groups =
    mode === 'FIXED'
      ? Array.from({ length: Math.ceil(questions.length / size) }, (_, i) =>
          questions.slice(i * size, (i + 1) * size),
        )
      : sectionRuns(questions).flatMap((run) => evenChunks(run.items, size));
  return groups.map((items, index) => ({ index, questionIds: items.map((q) => q.id) }));
}

/** Soal pertama di halaman yang belum lengkap (id), atau null. */
export function firstIncompleteOnPage(page, questionsById, answers) {
  if (!page) return null;
  for (const id of page.questionIds) {
    if (!isAnswerComplete(questionsById.get(id), answers[id])) return id;
  }
  return null;
}

/** Indeks halaman pertama yang masih punya soal belum lengkap; semua lengkap → halaman terakhir. */
export function firstIncompletePageIndex(pages, questionsById, answers) {
  const index = pages.findIndex((p) => firstIncompleteOnPage(p, questionsById, answers) !== null);
  return index === -1 ? Math.max(0, pages.length - 1) : index;
}
