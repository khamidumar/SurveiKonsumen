import { beforeEach, describe, expect, it } from 'vitest';

import { api, ensureAdmin, ORIGIN, resetLimits } from '../helpers/app.js';
import { clearRespondents, q } from '../helpers/db.js';
import { register, registerRespondent, VALID_PERSON } from '../helpers/respondent.js';

const PREVIEW = 'preview_mode=1';

function cookieNamed(res, name) {
  return (res.headers['set-cookie'] ?? []).find((c) => c.startsWith(`${name}=`)) ?? '';
}

let admin;
beforeEach(async () => {
  resetLimits();
  await clearRespondents();
  await q('UPDATE settings SET survey_open = true WHERE id = 1');
  admin = await ensureAdmin();
});

/** Registrasi dengan cookie tambahan (pratinjau dan/atau sesi admin). */
function registerWith(cookies, opts) {
  return register(VALID_PERSON, opts).set('Cookie', cookies.join('; '));
}

describe('Pratinjau: aktivasi (FR-A-51)', () => {
  it('cookie pratinjau tanpa sesi admin tidak memberi hak apa pun', async () => {
    await q('UPDATE settings SET survey_open = false WHERE id = 1');
    const closed = await registerWith([PREVIEW]);
    expect(closed.status).toBe(403);
    expect(closed.body.error.code).toBe('SURVEY_CLOSED');

    await q('UPDATE settings SET survey_open = true WHERE id = 1');
    const open = await registerWith([PREVIEW]);
    expect(open.status).toBe(201);
    const { rows } = await q('SELECT is_preview FROM respondents');
    expect(rows).toEqual([{ is_preview: false }]);

    const status = await api().get('/api/status').set('Cookie', PREVIEW);
    expect(status.body.preview).toBe(false);
  });

  it('sesi admin tanpa cookie pratinjau tetap responden asli', async () => {
    const res = await registerWith([admin.cookie]);
    expect(res.status).toBe(201);
    const { rows } = await q('SELECT is_preview FROM respondents');
    expect(rows).toEqual([{ is_preview: false }]);
  });

  it('cookie pratinjau + sesi admin: boleh daftar walau survei ditutup, ditandai pratinjau', async () => {
    await q('UPDATE settings SET survey_open = false WHERE id = 1');
    const status = await api().get('/api/status').set('Cookie', [PREVIEW, admin.cookie].join('; '));
    expect(status.body).toEqual({ surveyOpen: false, preview: true });

    const res = await registerWith([PREVIEW, admin.cookie]);
    expect(res.status).toBe(201);
    const { rows } = await q('SELECT is_preview FROM respondents');
    expect(rows).toEqual([{ is_preview: true }]);
  });
});

describe('Pratinjau: pengecualian data (FR-A-52)', () => {
  it('tidak muncul di daftar responden & tidak ikut deteksi duplikat', async () => {
    const opts = { ip: '203.0.113.7', userAgent: 'same-agent' };
    await registerRespondent({}, opts);
    const preview = await registerWith([PREVIEW, admin.cookie], opts);
    expect(preview.status).toBe(201);

    const { rows } = await q('SELECT id, is_preview, dup_flag FROM respondents ORDER BY seq');
    expect(rows.map((r) => [r.is_preview, r.dup_flag])).toEqual([
      [false, false],
      [true, false],
    ]);

    const list = await api().get('/api/admin/respondents').set('Cookie', admin.cookie);
    expect(list.body.items.map((r) => r.id)).toEqual([rows[0].id]);

    const stats = await api().get('/api/admin/stats').set('Cookie', admin.cookie);
    expect(stats.status).toBe(200);
    expect(JSON.stringify(stats.body)).not.toContain(rows[1].id);
  });
});

describe('Pratinjau: endpoint admin & keluar (FR-A-53, FR-A-54)', () => {
  it('start: wajib Origin, set cookie HttpOnly 2 jam, hapus sesi responden, audit', async () => {
    const blocked = await api()
      .post('/api/admin/preview/start')
      .set('Cookie', admin.cookie)
      .send({});
    expect(blocked.status).toBe(403);

    const bad = await api()
      .post('/api/admin/preview/start')
      .set('Cookie', admin.cookie)
      .set('Origin', ORIGIN())
      .send({ x: 1 });
    expect(bad.status).toBe(400);

    const res = await api()
      .post('/api/admin/preview/start')
      .set('Cookie', admin.cookie)
      .set('Origin', ORIGIN())
      .send({});
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, startPath: '/mulai' });
    const cookie = cookieNamed(res, 'preview_mode');
    expect(cookie).toMatch(/^preview_mode=1;/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Max-Age=7200/);
    expect(cookieNamed(res, 'rid')).toMatch(/Expires=Thu, 01 Jan 1970/);

    const { rows } = await q(
      "SELECT actor FROM audit_logs WHERE action = 'ADMIN_PREVIEW_START' ORDER BY id DESC LIMIT 1",
    );
    expect(rows[0].actor).toBe(admin.email);
  });

  it('daftar pratinjau hanya berisi responden pratinjau', async () => {
    await registerRespondent();
    const p = await registerWith([PREVIEW, admin.cookie]);
    expect(p.status).toBe(201);
    const res = await api().get('/api/admin/preview/respondents').set('Cookie', admin.cookie);
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toMatchObject({
      idResponden: expect.stringMatching(/^R-\d{5}$/),
      nama: VALID_PERSON.nama,
      status: 'SURVEYING',
    });
  });

  it('purge: wajib HAPUS, hanya menghapus pratinjau, dicatat di audit', async () => {
    await registerRespondent();
    await registerWith([PREVIEW, admin.cookie]);
    await registerWith([PREVIEW, admin.cookie]);

    const send = (body) =>
      api()
        .post('/api/admin/preview/purge')
        .set('Cookie', admin.cookie)
        .set('Origin', ORIGIN())
        .send(body);
    expect((await send({ confirmation: 'hapus' })).status).toBe(400);
    expect((await send({})).status).toBe(400);

    const res = await send({ confirmation: 'HAPUS' });
    expect(res.status).toBe(200);
    expect(res.body.deleted.respondents).toBe(2);
    const { rows } = await q('SELECT is_preview FROM respondents');
    expect(rows).toEqual([{ is_preview: false }]);
    const audit = await q(
      "SELECT detail FROM audit_logs WHERE action = 'ADMIN_PURGE_PREVIEW' ORDER BY id DESC LIMIT 1",
    );
    expect(audit.rows[0].detail.deleted.respondents).toBe(2);
  });

  it('stop: wajib Origin, menghapus cookie pratinjau dan sesi responden tanpa sesi admin', async () => {
    const blocked = await api().post('/api/preview/stop').send({});
    expect(blocked.status).toBe(403);

    const res = await api()
      .post('/api/preview/stop')
      .set('Origin', ORIGIN())
      .set('Cookie', 'preview_mode=1; rid=abc')
      .send({});
    expect(res.status).toBe(200);
    expect(cookieNamed(res, 'preview_mode')).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect(cookieNamed(res, 'rid')).toMatch(/Expires=Thu, 01 Jan 1970/);
  });
});
