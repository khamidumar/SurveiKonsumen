import { camelRow } from '../db/rows.js';

/** Kolom yang bisa diubah admin: [kolom SQL, field API]. Satu-satunya daftar; SQL dibangun darinya. */
const EDITABLE = [
  ['saldo_awal', 'saldoAwal'],
  ['max_qty_per_product', 'maxQtyPerProduct'],
  ['survey_open', 'surveyOpen'],
  ['randomize_question_order', 'randomizeQuestionOrder'],
  ['randomize_catalog_order', 'randomizeCatalogOrder'],
  ['pagination_mode', 'paginationMode'],
  ['questions_per_page', 'questionsPerPage'],
  ['auto_close_days', 'autoCloseDays'],
];
const COLUMNS = `${EDITABLE.map(([c]) => c).join(', ')}, updated_at`;

/** Nilai awal Setting sesuai PRD §15.1. */
export const SETTING_DEFAULTS = {
  saldoAwal: 500000,
  maxQtyPerProduct: 5,
  surveyOpen: true,
  randomizeQuestionOrder: false,
  randomizeCatalogOrder: true,
  paginationMode: 'SECTION',
  questionsPerPage: 10,
  autoCloseDays: 2,
};

/** Baris tunggal pengaturan; dibuat dengan nilai default bila belum ada. */
export async function getSettings(db, { forUpdate = false } = {}) {
  const lock = forUpdate ? ' FOR UPDATE' : '';
  let { rows } = await db.query(`SELECT ${COLUMNS} FROM settings WHERE id = 1${lock}`);
  if (rows.length === 0) {
    await ensureDefaults(db);
    ({ rows } = await db.query(`SELECT ${COLUMNS} FROM settings WHERE id = 1${lock}`));
  }
  return camelRow(rows[0]);
}

/** Buat baris setting bila belum ada; nilai yang sudah diubah admin tidak ditimpa. */
export async function ensureDefaults(db) {
  const cols = EDITABLE.map(([c]) => c).join(', ');
  const params = EDITABLE.map((_, i) => `$${i + 1}`).join(', ');
  await db.query(
    `INSERT INTO settings (id, ${cols}) VALUES (1, ${params}) ON CONFLICT (id) DO NOTHING`,
    EDITABLE.map(([, key]) => SETTING_DEFAULTS[key]),
  );
}

export async function updateSettings(db, s) {
  const sets = EDITABLE.map(([c], i) => `${c} = $${i + 1}`).join(', ');
  const { rows } = await db.query(
    `UPDATE settings SET ${sets} WHERE id = 1 RETURNING ${COLUMNS}`,
    EDITABLE.map(([, key]) => s[key]),
  );
  return camelRow(rows[0]);
}

export async function countRows(db) {
  const { rows } = await db.query('SELECT count(*)::int AS n FROM settings');
  return rows[0].n;
}
