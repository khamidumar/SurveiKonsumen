import { ADMIN_SESSION_COOKIE, adminCookieOptions } from '../../lib/auth.js';
import { clientIp } from '../../lib/client-ip.js';
import * as authService from '../../services/admin-auth.service.js';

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
  await authService.changePassword(req.admin, req.valid.body);
  res.json({ ok: true });
}

export async function session(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await authService.getAdminProfile(req.admin));
}
