import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { api, ensureAdmin, ORIGIN, resetLimits } from '../helpers/app.js';
import { q } from '../helpers/db.js';

const OWNER = 'admin-users-owner@survei.test';
const NEW_EMAIL = 'admin-baru@contoh.local';
const TEMP_PASSWORD = 'sementara-12345';
let owner;

function send(method, path, body, cookie = owner.cookie) {
  const req = api()[method](`/api/admin${path}`);
  return req.set('Origin', ORIGIN()).set('Cookie', cookie).send(body);
}

function login(email, password, ip = '198.51.100.90') {
  return api()
    .post('/api/admin/auth/login')
    .set('Origin', ORIGIN())
    .set('X-Forwarded-For', ip)
    .send({ email, password });
}

function cookieOf(res) {
  return res.headers['set-cookie'].find((c) => c.startsWith('admin_session=')).split(';')[0];
}

async function createNew(email = NEW_EMAIL) {
  const res = await send('post', '/admins', { email, password: TEMP_PASSWORD });
  expect(res.status).toBe(201);
  return res.body;
}

beforeAll(async () => {
  owner = await ensureAdmin(OWNER, 'kata-sandi-uji-123');
});

beforeEach(async () => {
  resetLimits();
  await q('DELETE FROM admin_users WHERE email = $1', [NEW_EMAIL]);
});

afterAll(async () => {
  await q('DELETE FROM admin_users WHERE email = ANY($1)', [[NEW_EMAIL, OWNER]]);
  await q('DELETE FROM audit_logs WHERE actor = $1', [OWNER]);
});

describe('GET /api/admin/admins', () => {
  it('menampilkan akun dengan penanda akun sendiri tanpa hash password', async () => {
    const res = await send('get', '/admins');
    expect(res.status).toBe(200);
    const me = res.body.admins.find((a) => a.email === OWNER);
    expect(me).toMatchObject({ isSelf: true, isActive: true });
    expect(JSON.stringify(res.body)).not.toMatch(/password_?hash/i);
  });
});

describe('POST /api/admin/admins', () => {
  it('membuat admin wajib ganti password, email boleh tidak asli, dan mencatat audit', async () => {
    const created = await createNew(' Admin-Baru@Contoh.local ');
    expect(created).toMatchObject({
      email: NEW_EMAIL,
      isActive: true,
      mustChangePassword: true,
      createdByEmail: OWNER,
      isSelf: false,
    });
    const res = await login(NEW_EMAIL, TEMP_PASSWORD);
    expect(res.status).toBe(200);
    expect(res.body.mustChangePassword).toBe(true);
    const { rows } = await q(
      "SELECT detail FROM audit_logs WHERE actor = $1 AND action = 'ADMIN_CREATE_ADMIN' ORDER BY id DESC LIMIT 1",
      [OWNER],
    );
    expect(rows[0].detail).toEqual({ email: NEW_EMAIL });
  });

  it('email yang sudah dipakai → 409 CONFLICT', async () => {
    await createNew();
    const res = await send('post', '/admins', { email: NEW_EMAIL, password: TEMP_PASSWORD });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('password sementara minimal 10 karakter', async () => {
    const res = await send('post', '/admins', { email: NEW_EMAIL, password: 'pendek' });
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/admin/admins/:id', () => {
  it('menonaktifkan: sesi akun itu langsung 401 dan login ditolak; bisa diaktifkan lagi', async () => {
    const created = await createNew();
    const cookie = cookieOf(await login(NEW_EMAIL, TEMP_PASSWORD));
    expect((await send('get', '/auth/session', undefined, cookie)).status).toBe(200);

    expect((await send('patch', `/admins/${created.id}`, { isActive: false })).status).toBe(200);
    expect((await send('get', '/auth/session', undefined, cookie)).status).toBe(401);
    const denied = await login(NEW_EMAIL, TEMP_PASSWORD, '198.51.100.91');
    expect(denied.status).toBe(401);
    expect(denied.body.error.message).toMatch(/dinonaktifkan/);

    expect((await send('patch', `/admins/${created.id}`, { isActive: true })).status).toBe(200);
    expect((await login(NEW_EMAIL, TEMP_PASSWORD, '198.51.100.92')).status).toBe(200);
  });

  it('tidak bisa menonaktifkan akun sendiri', async () => {
    const res = await send('patch', `/admins/${owner.id}`, { isActive: false });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('admin aktif terakhir tidak bisa dinonaktifkan', async () => {
    const created = await createNew();
    const cookie = cookieOf(await login(NEW_EMAIL, TEMP_PASSWORD));
    const others = await q('SELECT id FROM admin_users WHERE is_active AND id <> ALL($1)', [
      [owner.id, created.id],
    ]);
    const otherIds = others.rows.map((r) => r.id);
    await q('UPDATE admin_users SET is_active = false WHERE id = ANY($1)', [otherIds]);
    try {
      expect((await send('patch', `/admins/${owner.id}`, { isActive: false }, cookie)).status).toBe(
        200,
      );
      // Sekarang hanya admin baru yang aktif; pemilik sudah keluar sehingga tidak ada yang bisa
      // menonaktifkan admin baru, dan admin baru tidak bisa menonaktifkan dirinya sendiri.
      const self = await send('patch', `/admins/${created.id}`, { isActive: false }, cookie);
      expect(self.status).toBe(409);
    } finally {
      await q('UPDATE admin_users SET is_active = true WHERE id = ANY($1)', [
        [...otherIds, owner.id],
      ]);
      owner = await ensureAdmin(OWNER, 'kata-sandi-uji-123');
    }
  });

  it('id tidak dikenal → 404, id bukan UUID → 400', async () => {
    const missing = await send('patch', '/admins/00000000-0000-4000-8000-000000000000', {
      isActive: false,
    });
    expect(missing.status).toBe(404);
    expect((await send('patch', '/admins/bukan-uuid', { isActive: false })).status).toBe(400);
  });
});

describe('POST /api/admin/admins/:id/password', () => {
  it('mengatur password sementara, mencabut sesi lama, dan wajib ganti saat login', async () => {
    const created = await createNew();
    const cookie = cookieOf(await login(NEW_EMAIL, TEMP_PASSWORD));
    await q('UPDATE admin_users SET must_change_password = false WHERE id = $1', [created.id]);

    const res = await send('post', `/admins/${created.id}/password`, {
      password: 'sementara-baru-999',
    });
    expect(res.status).toBe(200);
    expect((await send('get', '/auth/session', undefined, cookie)).status).toBe(401);
    const again = await login(NEW_EMAIL, 'sementara-baru-999', '198.51.100.93');
    expect(again.status).toBe(200);
    expect(again.body.mustChangePassword).toBe(true);
  });

  it('tidak berlaku untuk akun sendiri', async () => {
    const res = await send('post', `/admins/${owner.id}/password`, {
      password: 'sementara-baru-999',
    });
    expect(res.status).toBe(409);
  });
});
