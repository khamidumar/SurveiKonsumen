import { beforeEach, describe, expect, it } from 'vitest';

import { hashSessionToken } from '../../lib/respondent-session.js';
import { api, ORIGIN, resetLimits } from '../helpers/app.js';
import { clearRespondents, q } from '../helpers/db.js';
import { deviceId, registerRespondent, resume } from '../helpers/respondent.js';

const INVALID_MESSAGE = 'Kode lanjut tidak valid. Periksa kembali kode Anda.';

beforeEach(async () => {
  resetLimits();
  await clearRespondents();
  await q('UPDATE settings SET survey_open = true WHERE id = 1');
});

describe('POST /api/respondents/resume', () => {
  it('melanjutkan sesi dengan kode valid dan mengeluarkan cookie baru', async () => {
    const { body } = await registerRespondent();
    const res = await resume(body.resumeCode);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, status: 'SURVEYING', nextRoute: '/survei' });
    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('rid='));
    expect(cookie.toLowerCase()).toContain('httponly');
  });

  it('menormalisasi kode (huruf kecil, tanpa tanda hubung/spasi)', async () => {
    const { body } = await registerRespondent();
    const res = await resume(body.resumeCode.toLowerCase().replace('-', ' '));
    expect(res.status).toBe(200);
  });

  it.each([['ZZZZ-9999'], ['abc'], [12345678], [null]])(
    'menolak kode %s dengan 404 INVALID_CODE',
    async (code) => {
      const res = await resume(code);
      expect(res.status).toBe(404);
      expect(res.body.error).toMatchObject({ code: 'INVALID_CODE', message: INVALID_MESSAGE });
    },
  );

  it('mengganti token lama: cookie lama tidak lagi berlaku untuk /api/me', async () => {
    const { body, cookie: oldCookie } = await registerRespondent();
    const before = await api().get('/api/me').set('Cookie', oldCookie);
    expect(before.status).toBe(200);

    const res = await resume(body.resumeCode);
    const newCookie = res.headers['set-cookie'].find((c) => c.startsWith('rid=')).split(';')[0];
    const { rows } = await q('SELECT token_hash FROM respondents WHERE id = $1', [
      body.respondent.id,
    ]);
    expect(rows[0].token_hash).toBe(hashSessionToken(newCookie.split('=')[1]));

    expect((await api().get('/api/me').set('Cookie', oldCookie)).status).toBe(401);
    expect((await api().get('/api/me').set('Cookie', newCookie)).status).toBe(200);
  });

  it('tetap bisa resume saat survei ditutup (responden lama)', async () => {
    const { body } = await registerRespondent();
    await q('UPDATE settings SET survey_open = false WHERE id = 1');
    expect((await resume(body.resumeCode)).status).toBe(200);
  });

  it('rate limit resume: 5 percobaan per menit per perangkat, perangkat lain di IP sama tetap boleh', async () => {
    const ip = '203.0.113.200';
    const device = deviceId(500);
    for (let i = 0; i < 5; i += 1) await resume('ZZZZ-9999', { ip, device });
    const res = await resume('ZZZZ-9999', { ip, device });
    expect(res.status).toBe(429);
    expect(res.body.error).toMatchObject({
      code: 'RATE_LIMITED',
      message: 'Terlalu banyak percobaan. Coba lagi sebentar lagi.',
    });
    expect((await resume('ZZZZ-9999', { ip, device: deviceId(501) })).status).toBe(404);
  });

  it('nextRoute sesuai status (SHOPPING -> /belanja, COMPLETED -> /selesai)', async () => {
    const { body } = await registerRespondent();
    await q(`UPDATE respondents SET status = 'SHOPPING' WHERE id = $1`, [body.respondent.id]);
    expect((await resume(body.resumeCode)).body).toMatchObject({
      status: 'SHOPPING',
      nextRoute: '/belanja',
    });
    await q(`UPDATE respondents SET status = 'COMPLETED' WHERE id = $1`, [body.respondent.id]);
    expect((await resume(body.resumeCode)).body).toMatchObject({
      status: 'COMPLETED',
      nextRoute: '/selesai',
    });
  });

  it('Origin asing -> 403', async () => {
    const res = await api()
      .post('/api/respondents/resume')
      .set('Origin', 'https://evil.example')
      .send({ code: 'ABCD-EFGH' });
    expect(res.status).toBe(403);
    expect(ORIGIN()).not.toBe('https://evil.example');
  });
});
