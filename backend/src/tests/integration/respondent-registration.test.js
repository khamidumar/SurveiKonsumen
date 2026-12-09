import { calculateAge } from '@survei/shared/age.js';
import { beforeEach, describe, expect, it } from 'vitest';

import { resetEnvCache } from '../../config/env.js';
import { listByRespondent } from '../../repositories/behavior-event.repo.js';
import { api, ORIGIN, resetLimits } from '../helpers/app.js';
import { clearRespondents, db, q } from '../helpers/db.js';
import { deviceId, register, registerRespondent, VALID_PERSON } from '../helpers/respondent.js';

const CODE_PATTERN =
  /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/;

beforeEach(async () => {
  resetLimits();
  await clearRespondents();
  await q('UPDATE settings SET survey_open = true, saldo_awal = 500000 WHERE id = 1');
});

describe('POST /api/respondents (registrasi)', () => {
  it('menolak field kosong/tidak valid (400 VALIDATION_ERROR + fieldErrors)', async () => {
    const res = await register({
      nama: '',
      tanggalLahir: '',
      gender: '',
      pendapatan: '',
      paylater: '',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toBe('Nama minimal 2 karakter.');
    expect(Object.keys(res.body.error.details)).toEqual(
      expect.arrayContaining(['nama', 'tanggalLahir', 'gender', 'pendapatan', 'paylater']),
    );
  });

  it('menolak field tambahan (skema strict)', async () => {
    const res = await register({ ...VALID_PERSON, saldoAwal: 999 });
    expect(res.status).toBe(400);
    const extra = await register({ ...VALID_PERSON, agama: 'X' });
    expect(extra.status).toBe(400);
    expect(extra.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('gender wajib dan harus kode yang dikenal; tidak ada baris tersimpan bila ditolak', async () => {
    const cases = [
      { ...VALID_PERSON, gender: undefined },
      { ...VALID_PERSON, gender: '' },
      { ...VALID_PERSON, gender: 'LAINNYA' },
      { ...VALID_PERSON, gender: 'laki_laki' },
    ];
    for (const body of cases) {
      const res = await register(body);
      expect(res.status, String(body.gender)).toBe(400);
      expect(res.body.error.details.gender).toContain('Pilih jenis kelamin.');
    }
    const { rows } = await q('SELECT count(*)::int AS n FROM respondents');
    expect(rows[0].n).toBe(0);
  });

  it('pendapatan dan paylater wajib dan harus kode yang dikenal', async () => {
    const noIncome = { ...VALID_PERSON, pendapatan: undefined };
    const noPaylater = { ...VALID_PERSON, paylater: undefined };
    const cases = [
      [noIncome, 'pendapatan', 'Pilih rentang pendapatan.'],
      [noPaylater, 'paylater', 'Pilih salah satu jawaban PayLater.'],
      [{ ...VALID_PERSON, pendapatan: '2_JUTA' }, 'pendapatan', 'Pilih rentang pendapatan.'],
      [{ ...VALID_PERSON, paylater: 'YA' }, 'paylater', 'Pilih salah satu jawaban PayLater.'],
    ];
    for (const [body, field, message] of cases) {
      const res = await register(body);
      expect(res.status, field).toBe(400);
      expect(res.body.error.details[field]).toContain(message);
    }
    const { rows } = await q('SELECT count(*)::int AS n FROM respondents');
    expect(rows[0].n).toBe(0);
  });

  it('menyimpan gender, pendapatan, dan paylater, tidak mengembalikannya di respons', async () => {
    const { body } = await registerRespondent({
      gender: 'PEREMPUAN',
      pendapatan: 'GTE_10JT',
      paylater: 'TIDAK_TAHU',
    });
    expect(body.respondent).not.toHaveProperty('pendapatan');
    expect(body.respondent).not.toHaveProperty('gender');
    const { rows } = await q('SELECT gender, pendapatan, paylater FROM respondents WHERE id = $1', [
      body.respondent.id,
    ]);
    expect(rows[0]).toEqual({
      gender: 'PEREMPUAN',
      pendapatan: 'GTE_10JT',
      paylater: 'TIDAK_TAHU',
    });
  });

  it('JSON rusak -> 400 INVALID_BODY', async () => {
    const res = await api()
      .post('/api/respondents')
      .set('Origin', ORIGIN())
      .set('Content-Type', 'application/json')
      .send('{"nama":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_BODY');
  });

  it('membuat responden, kode lanjut XXXX-XXXX, cookie rid HttpOnly SameSite=Lax 14 hari', async () => {
    const res = await register(VALID_PERSON);
    expect(res.status).toBe(201);
    expect(res.body.respondent).toMatchObject({
      nama: 'Budi Santoso',
      status: 'SURVEYING',
      usia: calculateAge(new Date('1995-06-15T00:00:00Z')),
    });
    expect(res.body.resumeCode).toMatch(CODE_PATTERN);
    expect(res.body.nextRoute).toBe('/survei');

    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('rid='));
    expect(cookie.toLowerCase()).toContain('httponly');
    expect(cookie.toLowerCase()).toContain('samesite=lax');
    expect(cookie).toContain(`Max-Age=${14 * 24 * 60 * 60}`);
    expect(cookie.toLowerCase()).not.toContain('secure');
  });

  it('menyimpan hash token (bukan token), kode tanpa tanda hubung, saldo awal, dan event STAGE_ENTER', async () => {
    const { cookie, body } = await registerRespondent({ nama: 'Siti Usia' });
    const token = cookie.split('=')[1];
    const { rows } = await q(
      'SELECT token_hash, resume_code, saldo_awal, usia, status, seed FROM respondents WHERE id = $1',
      [body.respondent.id],
    );
    expect(rows[0].token_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(rows[0].token_hash).not.toBe(token);
    expect(rows[0].resume_code).toBe(body.resumeCode.replace('-', ''));
    expect(rows[0].saldo_awal).toBe(500000);
    expect(rows[0].status).toBe('SURVEYING');

    const events = await listByRespondent(db(), body.respondent.id);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'STAGE_ENTER', meta: { stage: 'SURVEYING' } });
  });

  it('menolak registrasi saat survei ditutup (403 SURVEY_CLOSED)', async () => {
    await q('UPDATE settings SET survey_open = false WHERE id = 1');
    const res = await register(VALID_PERSON);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('SURVEY_CLOSED');
  });

  it('menolak tanggal lahir di masa depan dan usia di luar 10–100', async () => {
    const future = await register({ ...VALID_PERSON, tanggalLahir: '2999-01-01' });
    expect(future.status).toBe(400);
    expect(future.body.error.message).toBe('Tanggal lahir tidak boleh di masa depan.');
    const old = await register({ ...VALID_PERSON, tanggalLahir: '1900-01-01' });
    expect(old.body.error.message).toBe('Usia tidak memenuhi syarat (10–100 tahun).');
  });

  it('dupFlag per perangkat: perangkat sama → kedua responden; IP + UA sama beda perangkat → tidak', async () => {
    const office = { ip: '203.0.113.90', userAgent: 'UA-kantor-seragam' };
    const first = await registerRespondent({}, { ...office, device: deviceId(1) });
    const second = await registerRespondent(
      { nama: 'Andi Kedua' },
      { ...office, device: deviceId(1) },
    );
    const colleague = await registerRespondent(
      { nama: 'Citra Rekan' },
      { ...office, device: deviceId(2) },
    );
    const { rows } = await q('SELECT id, dup_flag, ip_hash, device_hash FROM respondents');
    const flag = Object.fromEntries(rows.map((r) => [r.id, r.dup_flag]));
    expect(flag[first.body.respondent.id]).toBe(true);
    expect(flag[second.body.respondent.id]).toBe(true);
    expect(flag[colleague.body.respondent.id]).toBe(false);
    // IP dan cookie perangkat tidak pernah disimpan mentah.
    for (const r of rows) {
      expect(r.ip_hash).toMatch(/^[a-f0-9]{64}$/);
      expect(r.device_hash).toMatch(/^[a-f0-9]{64}$/);
      expect(r.device_hash).not.toContain(deviceId(1));
    }
  });

  it('cookie sv_device: dibuat bila tidak ada/rusak (HttpOnly, 1 tahun), dipertahankan bila sah', async () => {
    const fresh = await register(VALID_PERSON);
    const cookie = fresh.headers['set-cookie'].find((c) => c.startsWith('sv_device='));
    expect(cookie).toMatch(/^sv_device=[a-f0-9]{32};/);
    expect(cookie.toLowerCase()).toContain('httponly');
    expect(cookie.toLowerCase()).toContain('samesite=lax');
    expect(cookie).toContain(`Max-Age=${365 * 24 * 60 * 60}`);

    const broken = await register({ ...VALID_PERSON, nama: 'Rusak Cookie' }, { device: 'x' });
    expect(broken.status).toBe(201);
    expect(broken.headers['set-cookie'].some((c) => /^sv_device=[a-f0-9]{32};/.test(c))).toBe(true);

    const kept = await register({ ...VALID_PERSON, nama: 'Cookie Sah' }, { device: deviceId(7) });
    expect(kept.headers['set-cookie'].some((c) => c.startsWith('sv_device='))).toBe(false);
  });

  it('jaringan kantor: 30 registrasi dari satu IP dengan perangkat berbeda semuanya berhasil', async () => {
    const ip = '203.0.113.150';
    for (let i = 0; i < 30; i += 1) {
      const res = await register(
        { ...VALID_PERSON, nama: 'Karyawan Kantor' },
        { ip, device: deviceId(100 + i) },
      );
      expect(res.status, `registrasi ke-${i + 1}`).toBe(201);
    }
    const { rows } = await q('SELECT count(*) FILTER (WHERE dup_flag)::int AS n FROM respondents');
    expect(rows[0].n).toBe(0);
  });

  it('rate limit 10 registrasi/menit per perangkat', async () => {
    const device = deviceId(201);
    for (let i = 0; i < 10; i += 1) {
      const res = await register({ ...VALID_PERSON, nama: 'Batas Uji' }, { device });
      expect(res.status).toBe(201);
    }
    const res = await register(VALID_PERSON, { device });
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    // Perangkat lain di IP yang sama tidak ikut terblokir.
    expect((await register(VALID_PERSON, { device: deviceId(202) })).status).toBe(201);
  });

  it('plafon per IP dari env RATE_LIMIT_REGISTER_PER_IP tetap menahan banjir dari satu sumber', async () => {
    const before = process.env.RATE_LIMIT_REGISTER_PER_IP;
    process.env.RATE_LIMIT_REGISTER_PER_IP = '3';
    resetEnvCache();
    resetLimits();
    try {
      const ip = '203.0.113.210';
      for (let i = 0; i < 3; i += 1) {
        expect((await register(VALID_PERSON, { ip, device: deviceId(300 + i) })).status).toBe(201);
      }
      const res = await register(VALID_PERSON, { ip, device: deviceId(399) });
      expect(res.status).toBe(429);
    } finally {
      if (before === undefined) delete process.env.RATE_LIMIT_REGISTER_PER_IP;
      else process.env.RATE_LIMIT_REGISTER_PER_IP = before;
      resetEnvCache();
      resetLimits();
    }
  });

  it('APP_EXTRA_ORIGINS: origin LAN yang didaftarkan diterima, origin lain tetap 403', async () => {
    const before = process.env.APP_EXTRA_ORIGINS;
    process.env.APP_EXTRA_ORIGINS = 'http://10.10.1.106:5173';
    resetEnvCache();
    try {
      const lan = await register(VALID_PERSON, { origin: 'http://10.10.1.106:5173' });
      expect(lan.status).toBe(201);
      const other = await register(VALID_PERSON, { origin: 'http://10.10.1.107:5173' });
      expect(other.status).toBe(403);
      expect(other.body.error.code).toBe('CSRF_BLOCKED');
    } finally {
      if (before === undefined) delete process.env.APP_EXTRA_ORIGINS;
      else process.env.APP_EXTRA_ORIGINS = before;
      resetEnvCache();
    }
  });

  it('Origin asing -> 403 CSRF_BLOCKED, tidak ada responden dibuat', async () => {
    const res = await api()
      .post('/api/respondents')
      .set('Origin', 'https://evil.example')
      .send(VALID_PERSON);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_BLOCKED');
    const { rows } = await q('SELECT count(*)::int AS n FROM respondents');
    expect(rows[0].n).toBe(0);
  });
});
