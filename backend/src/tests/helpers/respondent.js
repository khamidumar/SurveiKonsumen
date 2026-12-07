import { api, ORIGIN } from './app.js';

let ipCounter = 1;
/** IP unik per panggilan agar rate limit registrasi tidak saling memengaruhi. */
export function nextIp() {
  ipCounter += 1;
  return `198.51.100.${ipCounter % 250}`;
}

export function register(body, { ip = nextIp(), userAgent = 'vitest-agent' } = {}) {
  return api()
    .post('/api/respondents')
    .set('Origin', ORIGIN())
    .set('X-Forwarded-For', ip)
    .set('User-Agent', userAgent)
    .send(body);
}

export function resume(code, { ip = nextIp() } = {}) {
  return api()
    .post('/api/respondents/resume')
    .set('Origin', ORIGIN())
    .set('X-Forwarded-For', ip)
    .send({ code });
}

export function ridCookie(res) {
  const cookie = (res.headers['set-cookie'] ?? []).find((c) => c.startsWith('rid='));
  return cookie?.split(';')[0] ?? '';
}

export const VALID_PERSON = {
  nama: 'Budi Santoso',
  tanggalLahir: '1995-06-15',
  gender: 'LAKI_LAKI',
};

/** Daftar responden baru; kembalikan { res, cookie, body }. */
export async function registerRespondent(overrides = {}, opts = {}) {
  const res = await register({ ...VALID_PERSON, ...overrides }, opts);
  if (res.status !== 201) throw new Error(`registrasi gagal: ${res.status} ${res.text}`);
  return { res, cookie: ridCookie(res), body: res.body };
}
