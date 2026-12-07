/**
 * IP klien untuk rate limit & hash duplikat. `req.ip` sudah memperhitungkan
 * X-Forwarded-For hanya bila TRUST_PROXY aktif (lihat app.js), sehingga header itu
 * tidak bisa dipalsukan untuk menembus rate limit saat aplikasi tidak di belakang proxy.
 */
export function clientIp(req) {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}
