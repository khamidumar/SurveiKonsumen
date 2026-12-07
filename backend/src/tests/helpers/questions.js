import { DEFAULT_LABELS } from '../../../db/lib/seed.js';
import { SEED_QUESTIONS } from '../../../db/lib/seed-data.js';
import { insertSeedQuestion } from '../../repositories/question.repo.js';
import { getPool } from '../../db/pool.js';

/** Hapus responden + semua soal lalu isi ulang 10 soal seed (Q09 = attention check, nilai 4). */
export async function resetQuestionsToSeed() {
  const db = getPool();
  await db.query('DELETE FROM respondents');
  await db.query('DELETE FROM questions');
  for (const q of SEED_QUESTIONS) await insertSeedQuestion(db, { ...q, labels: DEFAULT_LABELS });
}
