import { calculateAge } from '@survei/shared/age.js';
import { beforeEach, describe, expect, it } from 'vitest';

import { listByRespondent } from '../../repositories/behavior-event.repo.js';
import { api, ORIGIN, resetLimits } from '../helpers/app.js';
import { clearRespondents, db, q } from '../helpers/db.js';
import { register, registerRespondent, VALID_PERSON } from '../helpers/respondent.js';

const CODE_PATTERN =
  /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/;

beforeEach(async () => {
  resetLimits();
  await clearRespondents();
  await q('UPDATE settings SET survey_open = true, saldo_awal = 500000 WHERE id = 1');
});

describe('POST /api/respondents (registrasi)', () => {
  it('menolak field kosong/tidak valid (400 VALIDATION_ERROR + fieldErrors)', async () => {
    const res = await register({ nama: '', tanggalLahir: '', gender: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toBe('Nama minimal 2 karakter.');
    expect(Object.keys(res.body.error.details)).toEqual(
      expect.arrayContaining(['nama', 'tanggalLahir', 'gender']),
    );
  });

  it('menolak field tambahan (skema strict)', async () => {
    const res = await register({ ...VALID_PERSON, saldoAwal: 999 });
    expect(res.status).toBe(400);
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
      gender: 'LAKI_LAKI',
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

  it('menandai dupFlag untuk IP + User-Agent yang sama (kedua responden)', async () => {
    const first = await registerRespondent({}, { ip: '203.0.113.90', userAgent: 'UA-sama' });
    const second = await registerRespondent(
      { nama: 'Andi Kedua' },
      { ip: '203.0.113.90', userAgent: 'UA-sama' },
    );
    const other = await registerRespondent(
      { nama: 'Citra Lain' },
      { ip: '203.0.113.90', userAgent: 'UA-beda' },
    );
    const { rows } = await q('SELECT id, dup_flag, ip_hash FROM respondents');
    const flag = Object.fromEntries(rows.map((r) => [r.id, r.dup_flag]));
    expect(flag[first.body.respondent.id]).toBe(true);
    expect(flag[second.body.respondent.id]).toBe(true);
    expect(flag[other.body.respondent.id]).toBe(false);
    // IP tidak disimpan mentah
    expect(rows.every((r) => r.ip_hash !== '203.0.113.90' && r.ip_hash.length === 64)).toBe(true);
  });

  it('rate limit 10 registrasi/menit per IP', async () => {
    const ip = '203.0.113.201';
    for (let i = 0; i < 10; i += 1) {
      const res = await register({ ...VALID_PERSON, nama: 'Batas Uji' }, { ip });
      expect(res.status).toBe(201);
    }
    const res = await register(VALID_PERSON, { ip });
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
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
