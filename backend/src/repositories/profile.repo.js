import { camelRow } from '../db/rows.js';
import { REAL_RESPONDENT } from './respondent.repo.js';

const R = `r.${REAL_RESPONDENT}`;

/**
 * Responden asli yang sudah selesai beserta penanda mutu (terlalu cepat, gagal cek perhatian,
 * duplikat) dan kriteria dominan belanja. Median durasi dihitung dari semua responden asli yang
 * punya durasi, sama seperti panel mutu dashboard.
 */
export async function completedRespondents(db, { speederRatio }) {
  const { rows } = await db.query(
    `WITH dur AS (
       SELECT r.id,
              CASE WHEN r.finished_at IS NOT NULL
                   THEN greatest(0, round(extract(epoch FROM r.finished_at - r.started_at)))::int
              END AS duration_seconds
         FROM respondents r WHERE ${R}),
     med AS (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY duration_seconds) AS median
               FROM dur WHERE duration_seconds IS NOT NULL)
     SELECT r.id, r.gender, r.pendapatan, r.usia, r.dup_flag,
            (r.attention_passed = false) AS attention_failed,
            (dur.duration_seconds IS NOT NULL AND med.median IS NOT NULL
               AND dur.duration_seconds < med.median * $1) AS too_fast,
            o.kriteria_dominan
       FROM respondents r
       JOIN dur ON dur.id = r.id
       CROSS JOIN med
       LEFT JOIN orders o ON o.respondent_id = r.id
      WHERE ${R} AND r.status = 'COMPLETED'
      ORDER BY r.seq ASC`,
    [speederRatio],
  );
  return rows.map(camelRow);
}

/** Jawaban per responden (kode soal, nilai, tanda reverse versi soal yang dijawab). */
export async function answersByRespondent(db, respondentIds) {
  if (respondentIds.length === 0) return new Map();
  const { rows } = await db.query(
    `SELECT a.respondent_id, q.code, a.value, q.is_reverse_coded
       FROM answers a JOIN questions q ON q.id = a.question_id
      WHERE a.respondent_id = ANY($1::uuid[])
      ORDER BY a.respondent_id, q.code`,
    [respondentIds],
  );
  const map = new Map();
  for (const row of rows) {
    const list = map.get(row.respondent_id) ?? [];
    list.push({ code: row.code, value: row.value, reversed: row.is_reverse_coded });
    map.set(row.respondent_id, list);
  }
  return map;
}
