import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { api, ensureAdmin, resetLimits } from '../helpers/app.js';
import { clearRespondents, insertRespondent, q } from '../helpers/db.js';
import {
  completedWithType,
  likertFor,
  removeInstrument,
  saveAnswers,
  seedInstrument,
} from '../helpers/profile-data.js';

let admin;
const profile = (query = '') =>
  api().get(`/api/admin/stats/profile${query}`).set('Cookie', admin.cookie);
const detail = (id) => api().get(`/api/admin/respondents/${id}`).set('Cookie', admin.cookie);
const share = (body, key) => Object.fromEntries(body.distribution.map((d) => [d.key, d[key]]));

beforeAll(async () => {
  admin = await ensureAdmin();
  await seedInstrument();
});
beforeEach(async () => {
  resetLimits();
  await clearRespondents();
});
afterAll(async () => {
  await clearRespondents();
  await removeInstrument();
});

/** Empat responden selesai: dua tipe H (laki-laki), satu I dan satu W (perempuan). */
async function seedFour() {
  await completedWithType('H', { usia: 22, kriteria: 'HARGA_MURAH' });
  await completedWithType('H', { usia: 23, kriteria: 'HARGA_MURAH' });
  await completedWithType('I', {
    gender: 'PEREMPUAN',
    pendapatan: 'LT_1JT',
    usia: 31,
    kriteria: 'DISKON_BESAR',
  });
  await completedWithType('W', { gender: 'PEREMPUAN', pendapatan: '5_7JT', usia: 45 });
}

describe('GET /api/admin/stats/profile', () => {
  it('sebaran tipe pembeli, total, dan silang kriteria dominan terbeli', async () => {
    await seedFour();
    const res = await profile();
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(4);
    expect(res.body.overall.n).toBe(4);
    expect(share(res.body.overall, 'count')).toMatchObject({ H: 2, I: 1, W: 1, K: 0 });
    expect(share(res.body.overall, 'percent')).toMatchObject({ H: 50, I: 25, W: 25 });
    const h = res.body.kriteria.find((r) => r.key === 'H');
    expect(h).toMatchObject({ n: 2 });
    expect(h.kriteria[0]).toMatchObject({ key: 'HARGA_MURAH', count: 2, percent: 100 });
    expect(res.body.groups).toEqual([]); // groupBy default: none
  });

  it('groupBy gender: kelompok berurutan dengan sebaran masing-masing', async () => {
    await seedFour();
    const { groups } = (await profile('?groupBy=gender')).body;
    expect(groups.map((g) => [g.key, g.n])).toEqual([
      ['LAKI_LAKI', 2],
      ['PEREMPUAN', 2],
    ]);
    expect(share(groups[0], 'percent').H).toBe(100);
    expect(share(groups[1], 'percent')).toMatchObject({ I: 50, W: 50 });
  });

  it('groupBy gender_usia dan usia memakai kelompok usia dashboard', async () => {
    await seedFour();
    const byAge = (await profile('?groupBy=usia')).body.groups;
    expect(byAge.map((g) => g.key)).toEqual(['20_24', '30_39', 'GTE_40']);
    const combined = (await profile('?groupBy=gender_usia')).body.groups;
    expect(combined.map((g) => g.key)).toEqual([
      'LAKI_LAKI|20_24',
      'PEREMPUAN|30_39',
      'PEREMPUAN|GTE_40',
    ]);
  });

  it('filter gender, pendapatan, dan usia mempersempit responden', async () => {
    await seedFour();
    expect((await profile('?gender=PEREMPUAN')).body.total).toBe(2);
    expect((await profile('?gender=PEREMPUAN&pendapatan=LT_1JT')).body.total).toBe(1);
    expect((await profile('?usia=20_24')).body.total).toBe(2);
    expect((await profile('?usia=20_24&gender=PEREMPUAN')).body.total).toBe(0);
  });

  it('hanya responden asli yang selesai: pratinjau dan yang belum selesai dikecualikan', async () => {
    await completedWithType('H');
    await completedWithType('H', { is_preview: true });
    const surveying = await insertRespondent({ status: 'SURVEYING' });
    await saveAnswers(surveying.id, likertFor('I'));
    const res = await profile();
    expect(res.body.total).toBe(1);
    expect(share(res.body.overall, 'count').I).toBe(0);
  });

  it('respons bermasalah (duplikat, gagal cek perhatian, terlalu cepat) dikecualikan default', async () => {
    await completedWithType('H');
    await completedWithType('H');
    await completedWithType('H');
    await completedWithType('I', { dup_flag: true });
    await completedWithType('I', { attention_passed: false });
    await completedWithType('I', { durationSeconds: 60 }); // < 0,5 × median
    const res = await profile();
    expect(res.body.total).toBe(3);
    expect(res.body.excludedFlagged).toBe(3);
    expect(share(res.body.overall, 'count').I).toBe(0);

    const all = (await profile('?includeFlagged=true')).body;
    expect(all.total).toBe(6);
    expect(all.excludedFlagged).toBe(0);
    expect(share(all.overall, 'count')).toMatchObject({ H: 3, I: 3 });
  });

  it('responden tanpa jawaban dihitung "belum cukup data", bukan dibuang', async () => {
    await completedWithType('H');
    await completedWithType(null);
    const { overall } = (await profile()).body;
    expect(overall.n).toBe(2);
    expect(overall.insufficient).toBe(1);
    expect(share(overall, 'percent').H).toBe(100);
  });

  it('soal bertanda reverse dibalik hanya untuk skor', async () => {
    await completedWithType(null);
    const r = await completedWithType(null);
    await q("UPDATE questions SET is_reverse_coded = true WHERE code IN ('V14_2', 'V14_3')");
    await saveAnswers(r.id, { V14_2: 1, V14_3: 1, V15_1: 6, V15_3: 6 });
    try {
      const res = await detail(r.id);
      // V14 dibalik 1→6 = 100; V15 = 100; H = 100.
      expect(res.body.profile.variables.V14.score).toBe(100);
      expect(res.body.profile.tendencies.H.score).toBe(100);
      const raw = res.body.answers.find((a) => a.code === 'V14_2');
      expect(raw.value).toBe(1); // data mentah tidak berubah
    } finally {
      await q("UPDATE questions SET is_reverse_coded = false WHERE code IN ('V14_2', 'V14_3')");
    }
  });

  it('tanpa data pribadi di respons', async () => {
    await completedWithType('H', { nama: 'Nama Rahasia Uji' });
    const text = JSON.stringify((await profile('?groupBy=gender_usia')).body);
    expect(text).not.toContain('Nama Rahasia Uji');
    expect(text).not.toContain('tanggal');
  });

  it('query asing atau nilai tidak sah ditolak', async () => {
    expect((await profile('?foo=1')).status).toBe(400);
    expect((await profile('?groupBy=agama')).status).toBe(400);
    expect((await profile('?gender=LAIN')).status).toBe(400);
  });

  it('401 tanpa sesi admin', async () => {
    expect((await api().get('/api/admin/stats/profile')).status).toBe(401);
  });
});

describe('GET /api/admin/respondents memuat ringkasan hasil', () => {
  it('kecenderungan tertinggi/terendah dan kriteria dominan; null bila belum ada data', async () => {
    const done = await completedWithType('H', { kriteria: 'HARGA_MURAH' });
    const empty = await insertRespondent({ status: 'SURVEYING' });
    const res = await api().get('/api/admin/respondents').set('Cookie', admin.cookie);
    expect(res.status).toBe(200);
    const byId = Object.fromEntries(res.body.items.map((r) => [r.id, r]));
    expect(byId[done.id]).toMatchObject({
      tertinggi: { code: 'H', score: 100 },
      terendah: { code: 'P', score: 40 },
      kriteriaDominan: 'HARGA_MURAH',
    });
    expect(byId[empty.id]).toMatchObject({
      tertinggi: null,
      terendah: null,
      kriteriaDominan: null,
    });
  });
});

describe('GET /api/admin/respondents/:id memuat profil', () => {
  it('profil dari jawaban + kriteria dominan belanja', async () => {
    const r = await completedWithType('H', { kriteria: 'HARGA_MURAH' });
    await saveAnswers(r.id, { V01_1: 2, V07_2: 3 });
    const res = await detail(r.id);
    expect(res.status).toBe(200);
    const { profile: p } = res.body;
    expect(p.type).toMatchObject({ kind: 'SINGLE', codes: ['H'], label: 'Pemburu harga' });
    expect(p.tendencies.H.level).toBe('HIGH');
    expect(p.kriteriaDominan).toBe('HARGA_MURAH');
    expect(p.choicePattern.counts.K).toBe(1); // V01_1 opsi B = K
    expect(p.priorities).toEqual([{ code: 'V07_2', variable: 'V07', value: 3 }]);
    expect(p.consistency).toBe('CAMPURAN'); // pilihan terbanyak K, tipe utama H
  });

  it('tanpa jawaban: belum cukup data, kriteria dominan null', async () => {
    const r = await insertRespondent({ status: 'SURVEYING' });
    const { profile: p } = (await detail(r.id)).body;
    expect(p.type.kind).toBe('INSUFFICIENT');
    expect(p.kriteriaDominan).toBeNull();
    expect(p.consistency).toBeNull();
  });
});
