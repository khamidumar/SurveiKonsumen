import {
  GENDER_LABEL,
  GENDER_VALUES,
  INCOME_RANGE_LABEL,
  INCOME_RANGE_VALUES,
  PAYLATER_LABEL,
  PAYLATER_VALUES,
  PRODUCT_CRITERIA_LABEL,
  QUALITY_LIST_LIMIT,
  SPEEDER_RATIO,
} from '@survei/shared/constants.js';

import { getPool } from '../db/pool.js';
import * as dashboard from '../repositories/dashboard.repo.js';
import { dashboardStats } from '../repositories/respondent.repo.js';
import { getSettings } from '../repositories/setting.repo.js';

const respondentCode = (seq) => `R-${String(seq).padStart(5, '0')}`;

function presentQuality(rows) {
  return {
    total: rows[0]?.total ?? 0,
    items: rows.map((r) => ({
      id: r.id,
      kode: respondentCode(r.seq),
      status: r.status,
      durationSeconds: r.durationSeconds ?? null,
      reasons: [
        r.tooFast && 'TOO_FAST',
        r.attentionFailed && 'ATTENTION_FAILED',
        r.duplicate && 'DUPLICATE',
      ].filter(Boolean),
    })),
  };
}

export async function getDashboardStats({ days = 14 } = {}) {
  const db = getPool();
  const [stats, settings, daily, funnel, quality] = await Promise.all([
    dashboardStats(db),
    getSettings(db),
    dashboard.dailyCounts(db, days),
    dashboard.funnelCounts(db),
    dashboard.qualityRows(db, { ratio: SPEEDER_RATIO, limit: QUALITY_LIST_LIMIT }),
  ]);
  return {
    respondents: {
      total: stats.total,
      byStatus: stats.byStatus,
      completed: stats.completed,
      dupFlag: stats.dupFlag,
      attentionCheckFailed: stats.attentionFailed,
    },
    averageDurationSeconds: stats.avgDurationSeconds ?? null,
    surveyOpen: settings?.surveyOpen ?? true,
    daily,
    funnel,
    quality: presentQuality(quality),
    speederRatio: SPEEDER_RATIO,
  };
}

/** Urutkan sesuai daftar kode tetap; nilai di luar daftar (data lama) di akhir. */
function byProfile(rows, values, labels) {
  const map = new Map(rows.map((r) => [r.key, r]));
  const known = values
    .filter((v) => map.has(v))
    .map((v) => ({ key: v, label: labels[v], ...pick(map.get(v)) }));
  const unknown = rows
    .filter((r) => !values.includes(r.key))
    .map((r) => ({ key: r.key ?? '-', label: r.key ?? 'Tidak diisi', ...pick(r) }));
  return [...known, ...unknown];
}

const pick = (r) => ({ orders: r.orders, avgTotalBelanja: r.avgTotalBelanja });

function presentShipping(rows) {
  const empty = { displayed: 0, purchased: 0 };
  const free = rows.find((r) => r.free) ?? empty;
  const paid = rows.find((r) => !r.free) ?? empty;
  const strip = ({ displayed, purchased }) => ({ displayed, purchased });
  return { free: strip(free), paid: strip(paid) };
}

export async function getShoppingStats() {
  const db = getPool();
  const [averages, kriteria, kategori, top, shipping, gender, pendapatan, paylater] =
    await Promise.all([
      dashboard.orderAverages(db),
      dashboard.itemsBy(db, 'kriteria'),
      dashboard.itemsBy(db, 'kategori'),
      dashboard.topProducts(db, 5),
      dashboard.shippingConversion(db),
      dashboard.spendBy(db, 'gender'),
      dashboard.spendBy(db, 'pendapatan'),
      dashboard.spendBy(db, 'paylater'),
    ]);
  return {
    ...averages,
    byKriteria: kriteria.map((r) => ({ ...r, label: PRODUCT_CRITERIA_LABEL[r.key] ?? r.key })),
    byKategori: kategori.map((r) => ({ ...r, label: r.key })),
    topProducts: top,
    shipping: presentShipping(shipping),
    byGender: byProfile(gender, GENDER_VALUES, GENDER_LABEL),
    byPendapatan: byProfile(pendapatan, INCOME_RANGE_VALUES, INCOME_RANGE_LABEL),
    byPaylater: byProfile(paylater, PAYLATER_VALUES, PAYLATER_LABEL),
  };
}
