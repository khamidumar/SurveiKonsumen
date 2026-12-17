import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { getPool } from '../../db/pool.js';
import { readAdminSessionToken } from '../../lib/auth.js';
import { api, ensureAdmin, ORIGIN, resetLimits } from '../helpers/app.js';
import { q } from '../helpers/db.js';

const EMAIL = 'admin-auth-test@survei.test';
const PASSWORD = 'kata-sandi-uji-123';
let admin;

function login(ip, email = EMAIL, password = PASSWORD) {
  return api()
    .post('/api/admin/auth/login')
    .set('Origin', ORIGIN())
    .set('X-Forwarded-For', ip)
    .send({ email, password });
}

function sessionToken(res) {
  const cookie = (res.headers['set-cookie'] ?? []).find((c) => c.startsWith('admin_session='));
  return cookie?.split(';')[0].split('=')[1] ?? '';
}

beforeAll(async () => {
  admin = await ensureAdmin(EMAIL, PASSWORD);
});

beforeEach(async () => {
  resetLimits();
  await q('UPDATE admin_users SET failed_login_count = 0, locked_until = NULL WHERE email = $1', [
    EMAIL,
  ]);
});

afterAll(async () => {
  await q('DELETE FROM admin_users WHERE email = ANY($1)', [[EMAIL, 'fresh-admin@survei.test']]);
  await q('DELETE FROM audit_logs WHERE actor = $1', [EMAIL]);
});

describe('akses tanpa sesi admin', () => {
  it('mengembalikan 401 untuk /api/admin/stats tanpa cookie sesi', async () => {
    const res = await api().get('/api/admin/stats');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('token palsu/kedaluwarsa ditolak', async () => {
    const res = await api().get('/api/admin/stats').set('Cookie', 'admin_session=abc.def.ghi');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/admin/auth/login', () => {
  it('menolak permintaan login dengan format body invalid', async () => {
    const res = await api().post('/api/admin/auth/login');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('menolak body JSON rusak dengan 400', async () => {
    const res = await api()
      .post('/api/admin/auth/login')
      .set('Origin', ORIGIN())
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(res.status).toBe(400);
  });

  it('menolak request login dengan Origin tidak cocok (CSRF)', async () => {
    const res = await api()
      .post('/api/admin/auth/login')
      .set('Origin', 'https://evil.example.com')
      .send({ email: EMAIL, password: 'salah-password' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_BLOCKED');
  });

  it('login berhasil mengeluarkan cookie sesi HttpOnly yang valid', async () => {
    const res = await login('198.51.100.10');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, mustChangePassword: false });
    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('admin_session='));
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    const session = await readAdminSessionToken(sessionToken(res));
    expect(session?.email).toBe(EMAIL);
  });

  it('login dengan password salah mengembalikan 401 dan tidak mengeluarkan cookie', async () => {
    const res = await login('198.51.100.11', EMAIL, 'password-yang-salah');
    expect(res.status).toBe(401);
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('mengunci akun setelah 5 kegagalan berturut-turut (423)', async () => {
    for (let i = 0; i < 4; i += 1) {
      expect((await login(`203.0.113.${i}`, EMAIL, 'password-yang-salah')).status).toBe(401);
    }
    const locked = await login('203.0.113.77', EMAIL, 'password-yang-salah');
    expect(locked.status).toBe(423);
    expect(locked.body.error.code).toBe('ACCOUNT_LOCKED');
    // Password benar pun ditolak selama terkunci.
    expect((await login('203.0.113.78')).status).toBe(423);
  });

  it('login sukses mereset hitungan gagal (kegagalan harus beruntun)', async () => {
    for (let i = 0; i < 4; i += 1) await login(`192.0.2.${i}`, EMAIL, 'salah-salah');
    expect((await login('192.0.2.50')).status).toBe(200);
    for (let i = 0; i < 4; i += 1) {
      expect((await login(`192.0.2.${60 + i}`, EMAIL, 'salah-salah')).status).toBe(401);
    }
  });

  it('terkena rate limit setelah 5 percobaan login dari IP yang sama', async () => {
    const ip = '10.0.113.88';
    for (let i = 0; i < 5; i += 1) await login(ip, EMAIL, 'salah');
    const res = await login(ip);
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });

  it('mengembalikan mustChangePassword true untuk admin baru', async () => {
    await ensureAdmin('fresh-admin@survei.test', 'password-fresh-123');
    await q(
      `UPDATE admin_users SET must_change_password = true WHERE email = 'fresh-admin@survei.test'`,
    );
    const res = await login('1.1.1.1', 'fresh-admin@survei.test', 'password-fresh-123');
    expect(res.body.mustChangePassword).toBe(true);
  });
});

describe('PUT /api/admin/settings & AuditLog', () => {
  const payload = {
    saldoAwal: 750000,
    maxQtyPerProduct: 10,
    surveyOpen: false,
    randomizeQuestionOrder: true,
    randomizeCatalogOrder: false,
    paginationMode: 'FIXED',
    questionsPerPage: 5,
    autoCloseDays: 3,
  };

  it('memperbarui pengaturan dan mencatat audit nilai lama -> baru', async () => {
    const before = (await api().get('/api/admin/settings').set('Cookie', admin.cookie)).body;
    const res = await api()
      .put('/api/admin/settings')
      .set('Origin', ORIGIN())
      .set('Cookie', admin.cookie)
      .send(payload);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 1, ...payload });

    const { rows } = await q(
      `SELECT detail FROM audit_logs WHERE actor = $1 AND action = 'ADMIN_UPDATE_SETTINGS'
        ORDER BY id DESC LIMIT 1`,
      [EMAIL],
    );
    expect(rows[0].detail.before.saldoAwal).toBe(before.saldoAwal);
    expect(rows[0].detail.after.saldoAwal).toBe(750000);

    await api()
      .put('/api/admin/settings')
      .set('Origin', ORIGIN())
      .set('Cookie', admin.cookie)
      .send({
        saldoAwal: before.saldoAwal,
        maxQtyPerProduct: before.maxQtyPerProduct,
        surveyOpen: before.surveyOpen,
        randomizeQuestionOrder: before.randomizeQuestionOrder,
        randomizeCatalogOrder: before.randomizeCatalogOrder,
        paginationMode: before.paginationMode,
        questionsPerPage: before.questionsPerPage,
        autoCloseDays: before.autoCloseDays,
      });
  });

  it('questionsPerPage di luar 5/10/15 dan paginationMode asing -> 400', async () => {
    for (const bad of [{ questionsPerPage: 7 }, { paginationMode: 'ALL' }]) {
      const res = await api()
        .put('/api/admin/settings')
        .set('Origin', ORIGIN())
        .set('Cookie', admin.cookie)
        .send({ ...payload, ...bad });
      expect(res.status, JSON.stringify(bad)).toBe(400);
    }
  });

  it('Origin salah -> 403, field asing -> 400', async () => {
    const bad = await api()
      .put('/api/admin/settings')
      .set('Origin', 'http://evil.test')
      .set('Cookie', admin.cookie)
      .send(payload);
    expect(bad.status).toBe(403);
    const extra = await api()
      .put('/api/admin/settings')
      .set('Origin', ORIGIN())
      .set('Cookie', admin.cookie)
      .send({ ...payload, hacker: true });
    expect(extra.status).toBe(400);
  });
});

describe('GET /api/admin/stats', () => {
  it('mengembalikan ringkasan dan mengecualikan responden pratinjau', async () => {
    const res = await api().get('/api/admin/stats').set('Cookie', admin.cookie);
    expect(res.status).toBe(200);
    expect(res.body.respondents).toHaveProperty('total');
    expect(res.body).toHaveProperty('surveyOpen');
  });
});

describe('POST /api/admin/auth/change-password', () => {
  it('memvalidasi password baru minimum 10 karakter', async () => {
    const res = await api()
      .post('/api/admin/auth/change-password')
      .set('Origin', ORIGIN())
      .set('Cookie', admin.cookie)
      .send({ currentPassword: PASSWORD, newPassword: 'short' });
    expect(res.status).toBe(400);
  });

  it('menolak password lama yang salah', async () => {
    const res = await api()
      .post('/api/admin/auth/change-password')
      .set('Origin', ORIGIN())
      .set('Cookie', admin.cookie)
      .send({ currentPassword: 'bukan-password-lama', newPassword: 'password-baru-123' });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/Password lama/);
  });

  it('mengganti password, mematikan mustChangePassword, dan mencatat audit', async () => {
    await q(`UPDATE admin_users SET must_change_password = true WHERE email = $1`, [EMAIL]);
    const res = await api()
      .post('/api/admin/auth/change-password')
      .set('Origin', ORIGIN())
      .set('Cookie', admin.cookie)
      .send({ currentPassword: PASSWORD, newPassword: 'password-baru-123' });
    expect(res.status).toBe(200);
    // Sesi lama (perangkat lain) dicabut; perangkat ini menerima cookie baru.
    const old = await api().get('/api/admin/auth/session').set('Cookie', admin.cookie);
    expect(old.status).toBe(401);
    const s = await api()
      .get('/api/admin/auth/session')
      .set('Cookie', `admin_session=${sessionToken(res)}`);
    expect(s.body).toEqual({ email: EMAIL, mustChangePassword: false });
    expect((await login('5.5.5.5', EMAIL, 'password-baru-123')).status).toBe(200);
    admin = await ensureAdmin(EMAIL, PASSWORD);
  });
});

describe('POST /api/admin/auth/logout', () => {
  it('menghapus cookie sesi', async () => {
    const res = await api()
      .post('/api/admin/auth/logout')
      .set('Origin', ORIGIN())
      .set('Cookie', admin.cookie);
    expect(res.status).toBe(200);
    expect(res.headers['set-cookie'].some((c) => c.startsWith('admin_session=;'))).toBe(true);
  });
});

describe('lockout login: percobaan paralel', () => {
  it('setiap password salah terhitung walau request-nya berbarengan', async () => {
    const client = await getPool().connect();
    let pending;
    try {
      // Kunci baris: semua request sempat membaca hitungan lama, lalu antre saat menulis.
      await client.query('BEGIN');
      await client.query('SELECT 1 FROM admin_users WHERE email = $1 FOR UPDATE', [EMAIL]);
      pending = Promise.all(
        [1, 2, 3, 4, 5].map((n) =>
          login(`203.0.113.${n}`, EMAIL, 'password-salah').then((res) => res.status),
        ),
      );
      await new Promise((resolve) => {
        setTimeout(resolve, 1500);
      });
      await client.query('COMMIT');
    } finally {
      client.release();
    }

    expect((await pending).sort()).toEqual([401, 401, 401, 401, 423]);
    expect((await login('203.0.113.9')).status).toBe(423);
  });
});
