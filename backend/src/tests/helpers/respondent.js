import { api, ORIGIN } from './app.js';

let ipCounter = 1;
/** IP unik per panggilan agar rate limit registrasi tidak saling memengaruhi. */
export function nextIp() {
  ipCounter += 1;
  return `198.51.100.${ipCounter % 250}`;
}

/** Nilai cookie `sv_device` yang sah dan deterministik untuk tes (32 hex). */
export function deviceId(n) {
  return n.toString(16).padStart(32, '0');
}

function withDevice(req, device) {
  return device ? req.set('Cookie', `sv_device=${device}`) : req;
}

/** Tanpa `device`, setiap request tampil sebagai perangkat baru (seperti browser tanpa cookie). */
export function register(
  body,
  { ip = nextIp(), userAgent = 'vitest-agent', origin = ORIGIN(), device } = {},
) {
  const req = api()
    .post('/api/respondents')
    .set('Origin', origin)
    .set('X-Forwarded-For', ip)
    .set('User-Agent', userAgent);
  return withDevice(req, device).send(body);
}

export function resume(code, { ip = nextIp(), device } = {}) {
  const req = api()
    .post('/api/respondents/resume')
    .set('Origin', ORIGIN())
    .set('X-Forwarded-For', ip);
  return withDevice(req, device).send({ code });
}

export function ridCookie(res) {
  const cookie = (res.headers['set-cookie'] ?? []).find((c) => c.startsWith('rid='));
  return cookie?.split(';')[0] ?? '';
}

export const VALID_PERSON = {
  nama: 'Budi Santoso',
  tanggalLahir: '1995-06-15',
  gender: 'LAKI_LAKI',
  pendapatan: '3_5JT',
  paylater: 'SESEKALI',
};

/** Daftar responden baru; kembalikan { res, cookie, body }. */
export async function registerRespondent(overrides = {}, opts = {}) {
  const res = await register({ ...VALID_PERSON, ...overrides }, opts);
  if (res.status !== 201) throw new Error(`registrasi gagal: ${res.status} ${res.text}`);
  return { res, cookie: ridCookie(res), body: res.body };
}
