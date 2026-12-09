import { camelRow } from '../db/rows.js';
import { REAL_RESPONDENT } from './respondent.repo.js';

const R = `r.${REAL_RESPONDENT}`;
const JKT = `'Asia/Jakarta'`;

/** Jumlah daftar & selesai per hari (zona Asia/Jakarta), hari tanpa data = 0. */
export async function dailyCounts(db, days) {
  const { rows } = await db.query(
    `WITH span AS (
       SELECT generate_series((now() AT TIME ZONE ${JKT})::date - ($1::int - 1),
                              (now() AT TIME ZONE ${JKT})::date, interval '1 day')::date AS day)
     SELECT to_char(span.day, 'YYYY-MM-DD') AS day,
            (SELECT count(*)::int FROM respondents r
              WHERE ${R} AND (r.started_at AT TIME ZONE ${JKT})::date = span.day) AS registered,
            (SELECT count(*)::int FROM respondents r
              WHERE ${R} AND (r.finished_at AT TIME ZONE ${JKT})::date = span.day) AS completed
       FROM span ORDER BY span.day`,
    [days],
  );
  return rows;
}

/** Tahap: daftar → survei selesai → isi keranjang → checkout. */
export async function funnelCounts(db) {
  const { rows } = await db.query(
    `SELECT count(*)::int AS registered,
            count(*) FILTER (WHERE r.survey_done_at IS NOT NULL
                               OR r.status IN ('SHOPPING', 'COMPLETED'))::int AS survey_done,
            count(*) FILTER (WHERE EXISTS (SELECT 1 FROM cart_items c WHERE c.respondent_id = r.id)
                               OR EXISTS (SELECT 1 FROM orders o WHERE o.respondent_id = r.id))::int
              AS cart_filled,
            count(*) FILTER (WHERE r.status = 'COMPLETED')::int AS completed
       FROM respondents r WHERE ${R}`,
  );
  return camelRow(rows[0]);
}

/**
 * Responden yang perlu ditinjau: terlalu cepat (durasi < ratio × median responden selesai),
 * gagal cek perhatian, atau flag duplikat. Tanpa nama/tanggal lahir.
 */
export async function qualityRows(db, { ratio, limit }) {
  const { rows } = await db.query(
    `WITH dur AS (
       SELECT r.id, r.seq, r.status, r.attention_passed, r.dup_flag, r.started_at,
              CASE WHEN r.finished_at IS NOT NULL
                   THEN greatest(0, round(extract(epoch FROM r.finished_at - r.started_at)))::int
              END AS duration_seconds
         FROM respondents r WHERE ${R}),
     med AS (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY duration_seconds) AS median
               FROM dur WHERE duration_seconds IS NOT NULL)
     SELECT dur.id, dur.seq, dur.status, dur.duration_seconds,
            (dur.duration_seconds IS NOT NULL AND med.median IS NOT NULL
               AND dur.duration_seconds < med.median * $1) AS too_fast,
            (dur.attention_passed = false) AS attention_failed,
            dur.dup_flag AS duplicate,
            count(*) OVER ()::int AS total
       FROM dur CROSS JOIN med
      WHERE (dur.duration_seconds IS NOT NULL AND med.median IS NOT NULL
               AND dur.duration_seconds < med.median * $1)
         OR dur.attention_passed = false OR dur.dup_flag
      ORDER BY dur.started_at DESC, dur.seq DESC
      LIMIT $2`,
    [ratio, limit],
  );
  return rows.map(camelRow);
}

export async function orderAverages(db) {
  const { rows } = await db.query(
    `SELECT count(*)::int AS orders,
            coalesce(round(avg(o.total_belanja)), 0)::int AS avg_total_belanja,
            coalesce(round(avg(o.sisa_saldo)), 0)::int AS avg_sisa_saldo,
            coalesce(round(avg(o.total_ongkir)), 0)::int AS avg_total_ongkir,
            coalesce(round(avg(o.jumlah_item)), 0)::int AS avg_jumlah_item
       FROM orders o JOIN respondents r ON r.id = o.respondent_id WHERE ${R}`,
  );
  const { rows: notif } = await db.query(
    `SELECT count(DISTINCT e.respondent_id)::int AS respondents
       FROM behavior_events e JOIN respondents r ON r.id = e.respondent_id
      WHERE ${R} AND e.type = 'INSUFFICIENT_BALANCE'`,
  );
  return { ...camelRow(rows[0]), insufficientBalanceRespondents: notif[0].respondents };
}

const ITEM_GROUP = { kriteria: 'oi.kriteria::text', kategori: 'oi.kategori' };

/** Qty terjual & jumlah pembeli per kriteria atau kategori. */
export async function itemsBy(db, field) {
  const col = ITEM_GROUP[field];
  if (!col) throw new Error(`Kolom grup tidak dikenal: ${field}`);
  const { rows } = await db.query(
    `SELECT ${col} AS key, sum(oi.qty)::int AS qty, count(DISTINCT o.respondent_id)::int AS buyers
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       JOIN respondents r ON r.id = o.respondent_id
      WHERE ${R} GROUP BY 1 ORDER BY qty DESC, key`,
  );
  return rows;
}

export async function topProducts(db, limit) {
  const { rows } = await db.query(
    `SELECT oi.kode, max(oi.nama) AS nama, sum(oi.qty)::int AS qty,
            count(DISTINCT o.respondent_id)::int AS buyers
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       JOIN respondents r ON r.id = o.respondent_id
      WHERE ${R} GROUP BY oi.kode ORDER BY qty DESC, oi.kode LIMIT $1`,
    [limit],
  );
  return rows;
}

/** Produk tampil vs dibeli, dipisah gratis ongkir dan berongkir (snapshot tanpa ongkir = 0). */
export async function shippingConversion(db) {
  const { rows } = await db.query(
    `SELECT (coalesce((pd.snapshot->>'ongkir')::int, 0) = 0) AS free,
            count(*)::int AS displayed,
            count(*) FILTER (WHERE EXISTS (
              SELECT 1 FROM order_items oi JOIN orders o ON o.id = oi.order_id
               WHERE o.respondent_id = pd.respondent_id AND oi.product_id = pd.product_id))::int
              AS purchased
       FROM product_displays pd JOIN respondents r ON r.id = pd.respondent_id
      WHERE ${R} GROUP BY 1`,
  );
  return rows;
}

const PROFILE_GROUP = {
  gender: 'r.gender',
  pendapatan: 'r.pendapatan',
  paylater: 'r.paylater',
};

/** Rata-rata total bayar per jenis kelamin, pendapatan, atau PayLater (hanya yang checkout). */
export async function spendBy(db, field) {
  const col = PROFILE_GROUP[field];
  if (!col) throw new Error(`Kolom profil tidak dikenal: ${field}`);
  const { rows } = await db.query(
    `SELECT ${col} AS key, count(*)::int AS orders,
            round(avg(o.total_belanja))::int AS avg_total_belanja
       FROM orders o JOIN respondents r ON r.id = o.respondent_id
      WHERE ${R} GROUP BY 1`,
  );
  return rows.map(camelRow);
}
