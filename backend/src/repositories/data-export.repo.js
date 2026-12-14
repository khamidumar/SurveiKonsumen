import { camelRow } from '../db/rows.js';
import { REAL_RESPONDENT } from './respondent.repo.js';

const R = `r.${REAL_RESPONDENT}`;

/** WHERE tambahan dari filter yang sudah divalidasi; nilai selalu lewat parameter. */
function buildFilter(filter, params) {
  const clauses = [];
  const add = (sql, value) => {
    params.push(value);
    clauses.push(sql.replace('?', `$${params.length}`));
  };
  if (filter.status) add('m.status = ?', filter.status);
  if (filter.startedFrom) add('m.started_at >= ?', filter.startedFrom);
  if (filter.startedTo) add('m.started_at <= ?', filter.startedTo);
  if (filter.gender) add('m.gender = ?', filter.gender);
  if (filter.ageFrom !== undefined) add('m.usia >= ?', filter.ageFrom);
  if (filter.ageTo !== undefined) add('m.usia < ?', filter.ageTo);
  if (filter.pendapatan) add('m.pendapatan = ?', filter.pendapatan);
  if (filter.paylater) add('m.paylater = ?', filter.paylater);
  if (filter.excludeFlagged) {
    clauses.push('NOT (m.dup_flag OR m.attention_failed IS TRUE OR m.too_fast)');
  }
  return clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
}

/**
 * Responden asli yang cocok dengan filter menu "Data & Ekspor", urut nomor daftar, beserta
 * penanda mutu (definisi sama dengan panel mutu dashboard: terlalu cepat = durasi < rasio ×
 * median semua responden asli yang punya durasi) dan tahap pengisian untuk rangkuman.
 */
export async function matchingRespondents(db, filter, { speederRatio }) {
  const params = [speederRatio];
  const where = buildFilter(filter, params);
  const { rows } = await db.query(
    `WITH dur AS (
       SELECT r.id,
              CASE WHEN r.finished_at IS NOT NULL
                   THEN greatest(0, round(extract(epoch FROM r.finished_at - r.started_at)))::int
              END AS duration_seconds
         FROM respondents r WHERE ${R}),
     med AS (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY duration_seconds) AS median
               FROM dur WHERE duration_seconds IS NOT NULL),
     m AS (
       SELECT r.id, r.seq, r.nama, r.usia, r.gender, r.pendapatan, r.paylater, r.status,
              r.started_at, r.dup_flag, dur.duration_seconds,
              (r.attention_passed = false) AS attention_failed,
              (dur.duration_seconds IS NOT NULL AND med.median IS NOT NULL
                 AND dur.duration_seconds < med.median * $1) AS too_fast,
              (r.survey_done_at IS NOT NULL OR r.status IN ('SHOPPING', 'COMPLETED')) AS survey_done,
              (EXISTS (SELECT 1 FROM cart_items c WHERE c.respondent_id = r.id)
                 OR o.id IS NOT NULL) AS cart_filled,
              o.kriteria_dominan
         FROM respondents r
         JOIN dur ON dur.id = r.id
         CROSS JOIN med
         LEFT JOIN orders o ON o.respondent_id = r.id
        WHERE ${R})
     SELECT * FROM m ${where}
      ORDER BY m.seq ASC`,
    params,
  );
  return rows.map(camelRow);
}
