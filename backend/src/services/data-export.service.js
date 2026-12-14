import { SPEEDER_RATIO } from '@survei/shared/constants.js';
import { formatRespondentId } from '@survei/shared/format.js';
import { AGE_BANDS } from '@survei/shared/profile/config.js';
import { scoreRespondent, tendencyExtremes } from '@survei/shared/profile/score.js';
import { endOfWibDay, startOfWibDay } from '@survei/shared/time.js';

import { getPool } from '../db/pool.js';
import { matchingRespondents } from '../repositories/data-export.repo.js';
import { answersByRespondent } from '../repositories/profile.repo.js';

/** Kelompok usia → batas `usia >= from` dan `usia < to` (to kosong untuk kelompok terakhir). */
function ageRange(key) {
  const i = AGE_BANDS.findIndex((b) => b.key === key);
  if (i === -1) return {};
  return { ageFrom: AGE_BANDS[i].from, ageTo: AGE_BANDS[i + 1]?.from };
}

function toRepoFilter(f) {
  return {
    status: f.status,
    startedFrom: f.dateFrom ? startOfWibDay(f.dateFrom) : undefined,
    startedTo: f.dateTo ? endOfWibDay(f.dateTo) : undefined,
    gender: f.gender,
    ...(f.usia ? ageRange(f.usia) : {}),
    pendapatan: f.pendapatan,
    paylater: f.paylater,
    excludeFlagged: f.excludeFlagged,
  };
}

/**
 * Responden yang cocok dengan filter menu "Data & Ekspor" (urut nomor daftar), lengkap dengan
 * profil kecenderungan. Filter kecenderungan = kecenderungan tertinggi, sama dengan kolom di menu
 * Responden; dihitung di sini karena skor tidak disimpan di DB. `db` boleh client transaksi
 * (ekspor memakai snapshot yang sama untuk daftar id dan isi sheet).
 */
export async function findMatchingRespondents(db, filters) {
  const rows = await matchingRespondents(db, toRepoFilter(filters), {
    speederRatio: SPEEDER_RATIO,
  });
  const answers = await answersByRespondent(
    db,
    rows.map((r) => r.id),
  );
  const scored = rows.map((r) => {
    const profile = scoreRespondent(answers.get(r.id) ?? []);
    const { highest, lowest } = tendencyExtremes(profile);
    return { ...r, profile, tertinggi: highest, terendah: lowest };
  });
  return filters.kecenderungan
    ? scored.filter((r) => r.tertinggi?.code === filters.kecenderungan)
    : scored;
}

/** `GET /api/admin/export/respondents`: satu halaman daftar + total yang cocok. */
export async function listMatchingRespondents({ page, pageSize, ...filters }) {
  const all = await findMatchingRespondents(getPool(), filters);
  const start = (page - 1) * pageSize;
  return {
    items: all.slice(start, start + pageSize).map((r) => ({
      id: r.id,
      idResponden: formatRespondentId(r.seq),
      nama: r.nama,
      usia: r.usia,
      gender: r.gender,
      status: r.status,
      startedAt: r.startedAt,
      tertinggi: r.tertinggi,
    })),
    pagination: {
      page,
      pageSize,
      total: all.length,
      totalPages: Math.max(1, Math.ceil(all.length / pageSize)),
    },
  };
}

const isFlagged = (r) => r.dupFlag || r.attentionFailed === true || r.tooFast;
const count = (rows, test) => rows.filter(test).length;

/** Angka progres, tahap, dan mutu dari responden yang cocok (bentuk sama dengan getDashboardStats). */
export function statsOf(rows) {
  const durations = rows.map((r) => r.durationSeconds).filter((d) => d !== null);
  const completed = count(rows, (r) => r.status === 'COMPLETED');
  return {
    respondents: {
      total: rows.length,
      completed,
      dupFlag: count(rows, (r) => r.dupFlag),
      attentionCheckFailed: count(rows, (r) => r.attentionFailed === true),
    },
    averageDurationSeconds: durations.length
      ? Math.round(durations.reduce((s, d) => s + d, 0) / durations.length)
      : null,
    funnel: {
      registered: rows.length,
      surveyDone: count(rows, (r) => r.surveyDone),
      cartFilled: count(rows, (r) => r.cartFilled),
      completed,
    },
    quality: { total: count(rows, isFlagged) },
  };
}
