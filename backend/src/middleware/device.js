import {
  DEVICE_COOKIE_NAME,
  deviceCookieOptions,
  generateDeviceId,
  isValidDeviceId,
} from '../lib/device.js';

/**
 * Pastikan request registrasi/resume punya penanda perangkat `req.deviceId` (cookie `sv_device`).
 * Cookie yang hilang, rusak, atau berformat asing diganti nilai baru. Dipakai untuk rate limit
 * per perangkat dan deteksi duplikat, karena di jaringan kantor banyak orang berbagi satu IP.
 */
export function attachDevice(req, res, next) {
  const current = req.cookies?.[DEVICE_COOKIE_NAME];
  if (isValidDeviceId(current)) {
    req.deviceId = current;
  } else {
    req.deviceId = generateDeviceId();
    res.cookie(DEVICE_COOKIE_NAME, req.deviceId, deviceCookieOptions());
  }
  next();
}
