import { describe, expect, it } from 'vitest';

import { buildPasswordResetEmail, buildResetUrl } from '../../lib/emails/password-reset.js';
import { hashResetToken } from '../../services/admin-password-reset.service.js';

describe('buildResetUrl', () => {
  it('memakai APP_URL dan path reset, token di query', () => {
    const url = buildResetUrl('https://survei.contoh.id/', 'abc_DEF-123');
    expect(url).toBe('https://survei.contoh.id/admin/reset-password?token=abc_DEF-123');
  });
});

describe('buildPasswordResetEmail', () => {
  it('teks & HTML memuat link dan masa berlaku; HTML di-escape', () => {
    const resetUrl = 'https://x.test/admin/reset-password?token=a&b=<c>';
    const mail = buildPasswordResetEmail({ resetUrl, expiresInMinutes: 30 });
    expect(mail.subject).toMatch(/password baru/i);
    expect(mail.text).toContain(resetUrl);
    expect(mail.text).toContain('30 menit');
    expect(mail.html).toContain('token=a&amp;b=&lt;c&gt;');
    expect(mail.html).not.toContain('<c>');
  });
});

describe('hashResetToken', () => {
  it('SHA-256 hex 64 karakter, deterministik', () => {
    expect(hashResetToken('token')).toMatch(/^[0-9a-f]{64}$/);
    expect(hashResetToken('token')).toBe(hashResetToken('token'));
    expect(hashResetToken('token')).not.toBe(hashResetToken('token2'));
  });
});
