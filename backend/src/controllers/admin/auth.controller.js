import { ADMIN_SESSION_COOKIE, adminCookieOptions } from '../../lib/auth.js';
import { clientIp } from '../../lib/client-ip.js';
import * as authService from '../../services/admin-auth.service.js';
import * as resetService from '../../services/admin-password-reset.service.js';

export async function login(req, res) {
  const { email, password } = req.valid.body;
  const result = await authService.loginAdmin({ email, password, ip: clientIp(req) });
  res.cookie(ADMIN_SESSION_COOKIE, result.token, adminCookieOptions());
  res.json({ ok: true, mustChangePassword: result.mustChangePassword });
}

export function logout(req, res) {
  res.clearCookie(ADMIN_SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
}

export async function changePassword(req, res) {
  const { token } = await authService.changePassword(req.admin, req.valid.body);
  res.cookie(ADMIN_SESSION_COOKIE, token, adminCookieOptions());
  res.json({ ok: true });
}

export async function forgotPassword(req, res) {
  await resetService.requestReset({ email: req.valid.body.email, ip: clientIp(req) });
  res.json({ ok: true });
}

export async function verifyResetToken(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await resetService.verifyResetToken(req.valid.body.token, clientIp(req)));
}

export async function resetPassword(req, res) {
  await resetService.resetPassword({ ...req.valid.body, ip: clientIp(req) });
  res.clearCookie(ADMIN_SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
}

export async function session(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await authService.getAdminProfile(req.admin));
}
