import { beforeEach, describe, expect, it, vi } from 'vitest';

import { api, ORIGIN, resetLimits } from '../helpers/app.js';
import { clearRespondents, q } from '../helpers/db.js';
import { registerRespondent, ridCookie } from '../helpers/respondent.js';

const TWELVE_HOURS = 12 * 60 * 60;

beforeEach(async () => {
  resetLimits();
  await clearRespondents();
  await q('UPDATE settings SET survey_open = true WHERE id = 1');
});

const idleFor = (id, interval) =>
  q('UPDATE respondents SET last_active_at = now() - $2::interval WHERE id = $1', [id, interval]);
const me = (cookie) => api().get('/api/me').set('Cookie', cookie);

describe('sesi responden: 12 jam sejak aktivitas terakhir', () => {
  it('cookie registrasi berumur 12 jam', async () => {
    const { res } = await registerRespondent();
    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('rid='));
    expect(cookie).toContain(`Max-Age=${TWELVE_HOURS}`);
  });

  it('diam kurang dari 12 jam: sesi masih berlaku', async () => {
    const { cookie, body } = await registerRespondent();
    await idleFor(body.respondent.id, '11 hours 50 minutes');
    expect((await me(cookie)).status).toBe(200);
  });

  it('diam lebih dari 12 jam: 401, dan request itu tidak menghidupkan sesi lagi', async () => {
    const { cookie, body } = await registerRespondent();
    await idleFor(body.respondent.id, '12 hours 1 minute');
    expect((await me(cookie)).status).toBe(401);
    expect((await me(cookie)).status).toBe(401);
  });

  it('request yang sah memperpanjang cookie dengan token yang sama', async () => {
    const { cookie } = await registerRespondent();
    const res = await me(cookie);
    expect(ridCookie(res)).toBe(cookie);
    const header = res.headers['set-cookie'].find((c) => c.startsWith('rid='));
    expect(header).toContain(`Max-Age=${TWELVE_HOURS}`);
    expect(header.toLowerCase()).toContain('httponly');
  });

  it('aktivitas di luar /api/me juga memajukan last_active_at', async () => {
    const { cookie, body } = await registerRespondent();
    await idleFor(body.respondent.id, '6 hours');
    await api().get('/api/shop/cart').set('Cookie', cookie);
    await vi.waitFor(async () => {
      const { rows } = await q(
        `SELECT last_active_at > now() - interval '1 minute' AS fresh FROM respondents WHERE id = $1`,
        [body.respondent.id],
      );
      expect(rows[0].fresh).toBe(true);
    });
  });
});

describe('kode lanjut sudah dihapus (PRD v1.32)', () => {
  it('registrasi dan /api/me tidak lagi memuat kode', async () => {
    const { body, cookie } = await registerRespondent();
    expect(body).not.toHaveProperty('resumeCode');
    expect((await me(cookie)).body).not.toHaveProperty('resumeCode');
  });

  it('endpoint resume tidak ada dan tidak mengeluarkan sesi', async () => {
    const { body } = await registerRespondent();
    const { rows } = await q('SELECT resume_code FROM respondents WHERE id = $1', [
      body.respondent.id,
    ]);
    const res = await api()
      .post('/api/respondents/resume')
      .set('Origin', ORIGIN())
      .send({ code: rows[0].resume_code });
    expect(res.status).toBe(404);
    expect(ridCookie(res)).toBe('');
  });
});
