/** Error API terstandar: `{ error: { code, message, details } }` dari server. */
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let unauthorizedHandler = null;

/**
 * Dipanggil sekali per respons 401 dari endpoint admin selain /api/admin/auth/** (sesi habis di
 * tengah kerja). Router memakainya untuk mengarahkan ke login tanpa menyentuh tiap halaman.
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const NETWORK_MESSAGE = 'Terjadi kesalahan jaringan.';
const networkError = () => new ApiError(0, 'NETWORK_ERROR', NETWORK_MESSAGE);

/** Batas tunggu untuk request kecil yang menahan alur responden (autosave, keranjang). */
export const REQUEST_TIMEOUT_MS = 15_000;

async function parseBody(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * fetch dengan cookie same-origin. Body objek dikirim sebagai JSON, FormData apa adanya.
 * Respons gagal dilempar sebagai ApiError(code). Dengan `timeout` (ms), request yang belum
 * selesai sampai batas itu dibatalkan dan dilempar sebagai NETWORK_ERROR.
 */
export async function request(method, url, { timeout, ...opts } = {}) {
  if (!timeout) return send(method, url, opts);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    return await send(method, url, { ...opts, signal: controller.signal });
  } catch (error) {
    throw controller.signal.aborted ? networkError() : error;
  } finally {
    clearTimeout(timer);
  }
}

async function send(method, url, { body, signal, keepalive }) {
  const init = { method, credentials: 'same-origin', signal, keepalive, headers: {} };
  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(url, init);
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw networkError();
  }
  const data = await parseBody(res);
  if (!res.ok) {
    if (res.status === 401 && url.startsWith('/api/admin/') && !url.startsWith('/api/admin/auth/')) {
      unauthorizedHandler?.();
    }
    const err = data?.error;
    throw new ApiError(
      res.status,
      err?.code ?? 'INTERNAL_ERROR',
      err?.message ?? 'Terjadi kesalahan. Silakan coba lagi.',
      err?.details,
    );
  }
  return data;
}

export const http = {
  get: (url, opts) => request('GET', url, opts),
  post: (url, body, opts) => request('POST', url, { ...opts, body }),
  put: (url, body, opts) => request('PUT', url, { ...opts, body }),
  patch: (url, body, opts) => request('PATCH', url, { ...opts, body }),
  delete: (url, opts) => request('DELETE', url, opts),
};

/** Buat query string dari objek, mengabaikan nilai kosong. */
export function qs(params) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params ?? {})) {
    if (v === undefined || v === null || v === '') continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}
