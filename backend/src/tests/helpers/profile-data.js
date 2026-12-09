import {
  TENDENCY_VARIABLES,
  VARIABLES,
} from '@survei/shared/profile/config.js';

import { INSTRUMENT_LIKERT_LABELS, INSTRUMENT_QUESTIONS } from '../../../db/lib/instrument-60.js';
import * as questions from '../../repositories/question.repo.js';
import { getPool } from '../../db/pool.js';
import { insertRespondent, q } from './db.js';

const QUESTION_CODE_PATTERN = '^V[0-9]{2}_[0-9]$';

/** Sisipkan 60 soal instrumen asli (kode V01_1 … V20_3); idempoten. */
export async function seedInstrument() {
  await q('DELETE FROM questions WHERE code ~ $1', [QUESTION_CODE_PATTERN]);
  for (const question of INSTRUMENT_QUESTIONS) {
    await questions.insertSeedQuestion(getPool(), {
      ...question,
      labels: question.type === 'CHOICE' ? null : INSTRUMENT_LIKERT_LABELS,
    });
  }
}

/** Hapus soal instrumen (jawaban ikut dibersihkan lewat clearRespondents sebelumnya). */
export async function removeInstrument() {
  await q('DELETE FROM answers WHERE question_id IN (SELECT id FROM questions WHERE code ~ $1)', [
    QUESTION_CODE_PATTERN,
  ]);
  await q('DELETE FROM questions WHERE code ~ $1', [QUESTION_CODE_PATTERN]);
}

/** Simpan jawaban `{ kodeSoal: nilai }` untuk satu responden. */
export async function saveAnswers(respondentId, values) {
  for (const [code, value] of Object.entries(values)) {
    await q(
      `INSERT INTO answers (respondent_id, question_id, value, question_text_snap)
       SELECT $1, id, $3, text FROM questions WHERE code = $2 AND is_current`,
      [respondentId, code, value],
    );
  }
}

/** Semua butir Likert variabel penyusun tendensi bernilai 3, kecuali kecenderungan `high`. */
export function likertFor(high, { value = 6 } = {}) {
  const all = [...new Set(Object.values(TENDENCY_VARIABLES).flat())];
  const hot = new Set(TENDENCY_VARIABLES[high] ?? []);
  return Object.fromEntries(
    all.flatMap((code) => {
      const variable = VARIABLES.find((v) => v.code === code);
      return variable.likert.map((item) => [item, hot.has(code) ? value : 3]);
    }),
  );
}

/**
 * Responden selesai dengan jawaban untuk tipe `type` (H, K, S, I, W, P). Durasi default
 * 600 detik; kolom lain lewat `extra`.
 */
export async function completedWithType(type, extra = {}) {
  const { kriteria, durationSeconds = 600, ...columns } = extra;
  const respondent = await insertRespondent({
    status: 'COMPLETED',
    gender: 'LAKI_LAKI',
    pendapatan: '3_5JT',
    usia: 22,
    finished_at: new Date(),
    started_at: new Date(Date.now() - durationSeconds * 1000),
    ...columns,
  });
  if (type) await saveAnswers(respondent.id, likertFor(type));
  if (kriteria) {
    await q(
      `INSERT INTO orders (respondent_id, saldo_awal, total_belanja, sisa_saldo, jumlah_item,
                           kriteria_dominan)
       VALUES ($1, 100000, 50000, 50000, 1, $2::product_criteria)`,
      [respondent.id, kriteria],
    );
  }
  return respondent;
}
