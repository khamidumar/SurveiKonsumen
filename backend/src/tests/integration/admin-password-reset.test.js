import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { setMailerForTesting } from '../../lib/mailer.js';
import { hashResetToken, waitForPendingMail } from '../../services/admin-password-reset.service.js';
import { api, ensureAdmin, ORIGIN, resetLimits } from '../helpers/app.js';
import { q } from '../helpers/db.js';

const EMAIL = 'reset-test@survei.test';
const PASSWORD = 'kata-sandi-uji-123';
const NEW_PASSWORD = 'password-baru-reset-1';
let admin;
let outbox;

function post(path, body, ip = '203.0.113.50') {
  return api()
    .post(`/api/admin/auth/${path}`)
    .set('Origin', ORIGIN())
    .set('X-Forwarded-For', ip)
    .send(body);
}

/** Minta link dan ambil token dari email yang tertampung. */
async function requestToken(email = EMAIL) {
  const res = await post('forgot-password', { email });
  expect(res.status).toBe(200);
  await waitForPendingMail();
  const mail = outbox.at(-1);
  const url = new URL(mail.text.match(/https?:\/\/\S+/)[0]);
  return url.searchParams.get('token');
}

beforeAll(async () => {
  admin = await ensureAdmin(EMAIL, PASSWORD);
});

beforeEach(async () => {
  resetLimits();
  outbox = [];
  setMailerForTesting(outbox);
  admin = await ensureAdmin(EMAIL, PASSWORD);
  await q('DELETE FROM admin_password_resets WHERE admin_user_id = $1', [admin.id]);
});

afterEach(() => setMailerForTesting(null));

afterAll(async () => {
  await q('DELETE FROM admin_users WHERE email = $1', [EMAIL]);
  await q('DELETE FROM audit_logs WHERE actor = $1', [EMAIL]);
});

describe('POST /api/admin/auth/forgot-password', () => {
  it('email terdaftar: mengirim link dan hanya menyimpan hash token', async () => {
    const token = await requestToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(outbox).toHaveLength(1);
    expect(outbox[0].to).toBe(EMAIL);
    expect(outbox[0].html).toContain('/admin/reset-password?token=');
    const { rows } = await q(
      'SELECT token_hash FROM admin_password_resets WHERE admin_user_id = $1',
      [admin.id],
    );
    expect(rows).toEqual([{ token_hash: hashResetToken(token) }]);
  });

  it('email tidak terdaftar: respons sama, tidak ada email', async () => {
    const res = await post('forgot-password', { email: 'tidak-ada@survei.test' });
    await waitForPendingMail();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(outbox).toHaveLength(0);
  });

  it('akun nonaktif tidak dikirimi link', async () => {
    await q('UPDATE admin_users SET is_active = false WHERE id = $1', [admin.id]);
    const res = await post('forgot-password', { email: EMAIL });
    await waitForPendingMail();
    expect(res.status).toBe(200);
    expect(outbox).toHaveLength(0);
  });

  it('dibatasi 3 permintaan per email', async () => {
    for (let i = 0; i < 3; i += 1) {
      expect((await post('forgot-password', { email: EMAIL }, `203.0.113.${60 + i}`)).status).toBe(
        200,
      );
    }
    const res = await post('forgot-password', { email: EMAIL }, '203.0.113.70');
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });

  it('menolak tanpa Origin yang sah (CSRF)', async () => {
    const res = await api()
      .post('/api/admin/auth/forgot-password')
      .set('Origin', 'https://evil.example')
      .send({ email: EMAIL });
    expect(res.status).toBe(403);
  });
});

describe('reset password dengan token', () => {
  it('verify mengembalikan email; reset mengganti password dan mencabut sesi lama', async () => {
    const token = await requestToken();
    const verify = await post('reset-password/verify', { token });
    expect(verify.status).toBe(200);
    expect(verify.body).toEqual({ email: EMAIL });

    const res = await post('reset-password', { token, newPassword: NEW_PASSWORD });
    expect(res.status).toBe(200);
    expect((await api().get('/api/admin/auth/session').set('Cookie', admin.cookie)).status).toBe(
      401,
    );
    const login = await post('login', { email: EMAIL, password: NEW_PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body.mustChangePassword).toBe(false);
    const { rows } = await q(
      "SELECT count(*)::int AS n FROM audit_logs WHERE actor = $1 AND action = 'ADMIN_RESET_PASSWORD'",
      [EMAIL],
    );
    expect(rows[0].n).toBeGreaterThan(0);
  });

  it('token hanya bisa dipakai sekali', async () => {
    const token = await requestToken();
    expect((await post('reset-password', { token, newPassword: NEW_PASSWORD })).status).toBe(200);
    const again = await post('reset-password', { token, newPassword: 'password-lain-12345' });
    expect(again.status).toBe(400);
    expect(again.body.error.code).toBe('INVALID_TOKEN');
  });

  it('token lama batal saat link baru diminta', async () => {
    const first = await requestToken();
    await requestToken();
    const res = await post('reset-password/verify', { token: first });
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  it('token kedaluwarsa ditolak', async () => {
    const token = await requestToken();
    await q("UPDATE admin_password_resets SET expires_at = now() - interval '1 minute'");
    const res = await post('reset-password', { token, newPassword: NEW_PASSWORD });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  it('token acak dan format salah ditolak', async () => {
    const random = await post('reset-password/verify', { token: 'A'.repeat(43) });
    expect(random.body.error.code).toBe('INVALID_TOKEN');
    const malformed = await post('reset-password/verify', { token: 'pendek' });
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('password baru minimal 10 karakter', async () => {
    const token = await requestToken();
    const res = await post('reset-password', { token, newPassword: 'pendek' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
