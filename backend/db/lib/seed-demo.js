import { TENDENCY_CODES, TENDENCY_VARIABLES, VARIABLES } from '@survei/shared/profile/config.js';

import { computeDominantCriteria, computeDominantKategori } from '../../src/lib/order-dominance.js';
import { assertResettableDatabase } from './guard.js';
import {
  buildEvents,
  DEMO_CODE_PREFIX,
  DEMO_SPECS,
  demoName,
  demoProfile,
  minutes,
  RESUME_ALPHABET,
  SALDO,
  sha,
  snapshotOf,
  timestampsFor,
} from './seed-demo-data.js';

export { DEMO_CODE_PREFIX, DEMO_SPECS, DEMO_SUFFIX } from './seed-demo-data.js';

/** Hanya dengan `--yes`, bukan produksi, dan hanya di database dev/tes aplikasi ini. */
export function assertDemoSeedAllowed({ yes, databaseUrl, nodeEnv = process.env.NODE_ENV }) {
  if (!yes) throw new Error('db:seed:demo butuh flag --yes.');
  assertResettableDatabase(databaseUrl, nodeEnv);
}

export async function deleteDemoRespondents(client) {
  const { rowCount } = await client.query(
    `DELETE FROM respondents WHERE resume_code LIKE '${DEMO_CODE_PREFIX}%'`,
  );
  return rowCount;
}

async function insertRespondent(client, spec, i, t) {
  const shopping = spec.status === 'SHOPPING' || spec.status === 'COMPLETED';
  const { rows } = await client.query(
    `INSERT INTO respondents (token_hash, resume_code, nama, tanggal_lahir, usia, pendapatan,
       status, seed, saldo_awal, attention_passed, dup_flag, ip_hash, ua_hash, started_at,
       survey_started_at, survey_done_at, shopping_start_at, finished_at, last_active_at, paylater, gender)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
     RETURNING id`,
    [
      sha(`demo-token-${i}`),
      `${DEMO_CODE_PREFIX}${RESUME_ALPHABET[i]}AAA`,
      demoName(i, spec),
      `${1990 + (i % 10)}-${String((i % 12) + 1).padStart(2, '0')}-${String(10 + (i % 18)).padStart(2, '0')}`,
      26 + (i % 12),
      demoProfile(i).pendapatan,
      spec.status,
      1000 + i,
      shopping ? SALDO : null,
      spec.attention ?? null,
      spec.dup ?? false,
      sha(`demo-ip-${i % 3}`),
      sha(`demo-ua-${i % 2}`),
      t.startedAt,
      t.surveyStartedAt,
      t.surveyDoneAt,
      t.shoppingStartAt,
      t.finishedAt,
      t.lastActiveAt,
      demoProfile(i).paylater,
      demoProfile(i).gender,
    ],
  );
  return rows[0].id;
}

async function insertOrder(client, respondentId, spec, products, t) {
  const items = spec.cart.map((c, n) => {
    const p = products[c.productIndex];
    const s = snapshotOf(p, spec.token);
    const hargaFinal = p.harga_diskon ?? p.harga_normal;
    return {
      productId: p.id,
      kode: s.kode,
      grup: s.grup,
      nama: s.nama,
      kategori: s.kategori,
      kriteria: p.kriteria,
      hargaNormal: p.harga_normal,
      hargaFinal,
      qty: c.qty,
      subtotal: hargaFinal * c.qty,
      addSeq: n + 1,
    };
  });
  const total = items.reduce((sum, it) => sum + it.subtotal, 0);
  const jumlahItem = items.reduce((sum, it) => sum + it.qty, 0);
  const { rows } = await client.query(
    `INSERT INTO orders (respondent_id, saldo_awal, total_belanja, sisa_saldo, jumlah_item,
       kriteria_dominan, kategori_dominan, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [
      respondentId,
      SALDO,
      total,
      SALDO - total,
      jumlahItem,
      computeDominantCriteria(items),
      computeDominantKategori(items),
      t.finishedAt,
    ],
  );
  const orderId = rows[0].id;
  for (const it of items) {
    await client.query(
      `INSERT INTO order_items (order_id, product_id, kode, grup, nama, kategori, kriteria,
         harga_normal, harga_final, qty, subtotal, add_seq)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        orderId,
        it.productId,
        it.kode,
        it.grup,
        it.nama,
        it.kategori,
        it.kriteria,
        it.hargaNormal,
        it.hargaFinal,
        it.qty,
        it.subtotal,
        it.addSeq,
      ],
    );
  }
  return { id: orderId, totalBelanja: total, jumlahItem };
}

/**
 * Nilai demo 1–6 yang sah untuk jenis soalnya. Soal skala dari variabel penyusun kecenderungan
 * "persona" responden (bergilir H, K, S, I, W, P per indeks) dijawab tinggi, sisanya rendah,
 * supaya dashboard profil menampilkan tipe pembeli yang berbeda-beda. Pilihan ganda berputar.
 */
function demoValue(q, k, i) {
  if (q.type !== 'CHOICE') {
    const persona = TENDENCY_CODES[i % TENDENCY_CODES.length];
    // Variabel dicari dari konfigurasi (bukan awalan kode): V07_1 termasuk variabel V06.
    const owner = VARIABLES.find((v) => v.likert.includes(q.code))?.code;
    const high = TENDENCY_VARIABLES[persona].includes(owner);
    return high ? 5 + (k % 2) : 2 + (k % 2);
  }
  return (k % q.options.length) + 1;
}

async function seedOne(client, spec, i, products, questions) {
  const t = timestampsFor(spec, i);
  const id = await insertRespondent(client, spec, i, t);
  for (const [n, q] of questions.slice(0, spec.answers).entries()) {
    await client.query(
      `INSERT INTO answers (respondent_id, question_id, value, other_text, question_text_snap,
         answered_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        id,
        q.id,
        demoValue(q, i + n, i),
        demoValue(q, i + n, i) === q.other_option ? 'Jawaban lain responden demo' : null,
        spec.token && n === 0 ? `${spec.token}Soal demo ${q.code}` : q.text,
        minutes(t.surveyStartedAt ?? t.startedAt, n / 4),
      ],
    );
  }
  const shown = products.slice(0, spec.displays);
  for (const [n, p] of shown.entries()) {
    await client.query(
      `INSERT INTO product_displays (respondent_id, product_id, position, snapshot)
       VALUES ($1, $2, $3, $4::jsonb)`,
      [id, p.id, n + 1, JSON.stringify(snapshotOf(p, spec.token))],
    );
  }
  for (const [n, c] of spec.cart.entries()) {
    await client.query(
      `INSERT INTO cart_items (respondent_id, product_id, qty, add_seq, first_added_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        id,
        products[c.productIndex].id,
        c.qty,
        n + 1,
        minutes(t.shoppingStartAt ?? t.startedAt, 2 + n / 60),
      ],
    );
  }
  const order =
    spec.status === 'COMPLETED' ? await insertOrder(client, id, spec, products, t) : null;
  for (const e of buildEvents(spec, t, products, order)) {
    await client.query(
      `INSERT INTO behavior_events (respondent_id, type, product_id, qty, duration_ms, meta, client_ts, server_ts)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $7)`,
      [
        id,
        e.type,
        e.productId ?? null,
        e.qty ?? null,
        e.durationMs ?? null,
        e.meta ? JSON.stringify(e.meta) : null,
        e.at,
      ],
    );
  }
  return Boolean(order);
}

/** Ganti seluruh data demo (idempoten: demo lama dihapus dulu) dalam satu transaksi. */
export async function runDemoSeed(client, { yes = false, databaseUrl, nodeEnv } = {}) {
  assertDemoSeedAllowed({ yes, databaseUrl, nodeEnv });
  const { rows: products } = await client.query(
    `SELECT * FROM products WHERE is_active AND deleted_at IS NULL ORDER BY kode LIMIT 8`,
  );
  if (products.length < 8) {
    throw new Error('db:seed:demo butuh minimal 8 produk aktif. Jalankan pnpm db:seed lebih dulu.');
  }
  const { rows: questions } = await client.query(
    `SELECT id, code, text, type, options, other_option FROM questions
      WHERE is_current AND is_active AND deleted_at IS NULL ORDER BY sort_order`,
  );
  await client.query('BEGIN');
  try {
    const deleted = await deleteDemoRespondents(client);
    let orders = 0;
    for (const [i, spec] of DEMO_SPECS.entries()) {
      if (await seedOne(client, spec, i, products, questions)) orders += 1;
    }
    await client.query('COMMIT');
    return { deleted, respondents: DEMO_SPECS.length, orders };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}
