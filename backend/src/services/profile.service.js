import { SPEEDER_RATIO } from '@survei/shared/constants.js';
import { buildGroups, kriteriaCross, scaleReliability } from '@survei/shared/profile/aggregate.js';
import { ageBand, scoreRespondent } from '@survei/shared/profile/score.js';

import { getPool } from '../db/pool.js';
import * as repo from '../repositories/profile.repo.js';

/**
 * Profil satu responden dari jawaban yang ada (`[{ code, value, reversed }]`) dan kriteria
 * dominan belanjanya (null bila belum checkout). Dihitung saat dibaca; tidak disimpan.
 */
export function buildRespondentProfile(answers, kriteriaDominan = null) {
  return { ...scoreRespondent(answers), kriteriaDominan };
}

const isFlagged = (r) => r.dupFlag || r.attentionFailed || r.tooFast;

function matchesFilter(r, { gender, pendapatan, usia }) {
  return (
    (!gender || r.gender === gender) &&
    (!pendapatan || r.pendapatan === pendapatan) &&
    (!usia || ageBand(r.usia) === usia)
  );
}

/** Dashboard: sebaran tipe pembeli per kelompok, silang kriteria belanja, dan mutu skala. */
export async function getProfileStats({ gender, pendapatan, usia, groupBy, includeFlagged }) {
  const db = getPool();
  const all = await repo.completedRespondents(db, { speederRatio: SPEEDER_RATIO });
  const filtered = all.filter((r) => matchesFilter(r, { gender, pendapatan, usia }));
  const kept = includeFlagged ? filtered : filtered.filter((r) => !isFlagged(r));
  const answers = await repo.answersByRespondent(
    db,
    kept.map((r) => r.id),
  );
  const items = kept.map((r) => ({
    gender: r.gender,
    pendapatan: r.pendapatan,
    usia: r.usia,
    kriteriaDominan: r.kriteriaDominan,
    profile: scoreRespondent(answers.get(r.id) ?? []),
  }));
  return summarizeProfiles(items, {
    groupBy,
    includeFlagged,
    excludedFlagged: includeFlagged ? 0 : filtered.length - kept.length,
  });
}

/** Ringkasan profil dari item `{ gender, pendapatan, usia, kriteriaDominan, profile }`. */
export function summarizeProfiles(items, { groupBy, includeFlagged, excludedFlagged }) {
  return {
    groupBy,
    includeFlagged,
    total: items.length,
    excludedFlagged,
    overall: buildGroups(items, 'none')[0],
    groups: groupBy === 'none' ? [] : buildGroups(items, groupBy),
    kriteria: kriteriaCross(items),
    reliability: scaleReliability(items),
  };
}
