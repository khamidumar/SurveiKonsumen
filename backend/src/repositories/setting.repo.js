import { camelRow } from '../db/rows.js';

const COLUMNS = `saldo_awal, catalog_size, dominant_ratio, max_qty_per_product, survey_open,
  randomize_question_order, randomize_catalog_order, updated_at`;

/** Nilai awal Setting sesuai PRD §15.1. */
export const SETTING_DEFAULTS = {
  saldoAwal: 500000,
  catalogSize: 20,
  dominantRatio: 70,
  maxQtyPerProduct: 5,
  surveyOpen: true,
  randomizeQuestionOrder: false,
  randomizeCatalogOrder: true,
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
  const d = SETTING_DEFAULTS;
  await db.query(
    `INSERT INTO settings (id, saldo_awal, catalog_size, dominant_ratio, max_qty_per_product,
       survey_open, randomize_question_order, randomize_catalog_order)
     VALUES (1, $1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (id) DO NOTHING`,
    [
      d.saldoAwal,
      d.catalogSize,
      d.dominantRatio,
      d.maxQtyPerProduct,
      d.surveyOpen,
      d.randomizeQuestionOrder,
      d.randomizeCatalogOrder,
    ],
  );
}

export async function updateSettings(db, s) {
  const { rows } = await db.query(
    `UPDATE settings
        SET saldo_awal = $1, catalog_size = $2, dominant_ratio = $3, max_qty_per_product = $4,
            survey_open = $5, randomize_question_order = $6, randomize_catalog_order = $7
      WHERE id = 1
      RETURNING ${COLUMNS}`,
    [
      s.saldoAwal,
      s.catalogSize,
      s.dominantRatio,
      s.maxQtyPerProduct,
      s.surveyOpen,
      s.randomizeQuestionOrder,
      s.randomizeCatalogOrder,
    ],
  );
  return camelRow(rows[0]);
}

export async function countRows(db) {
  const { rows } = await db.query('SELECT count(*)::int AS n FROM settings');
  return rows[0].n;
}
