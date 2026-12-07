/**
 * Pengaman lingkungan tes: tes integrasi WAJIB memakai database terpisah.
 * Fungsi murni agar aturannya bisa diuji tanpa menyentuh process.env.
 */
export function dbNameFromUrl(url) {
  try {
    return new URL(url).pathname.replace(/^\//, '').split('?')[0] || '(unknown)';
  } catch {
    return '(unparseable)';
  }
}

export function resolveTestDatabaseUrl(devDatabaseUrl, testDatabaseUrl) {
  const testUrl = testDatabaseUrl?.trim();
  if (!testUrl) {
    throw new Error(
      '[test-env] DATABASE_URL_TEST wajib diisi. Tes integrasi tidak boleh memakai database pengembangan.',
    );
  }
  const devUrl = devDatabaseUrl?.trim();
  if (devUrl && devUrl === testUrl) {
    throw new Error(
      '[test-env] DATABASE_URL_TEST tidak boleh sama dengan DATABASE_URL. Gunakan database terpisah.',
    );
  }
  if (devUrl && dbNameFromUrl(devUrl) === dbNameFromUrl(testUrl)) {
    throw new Error('[test-env] Nama database tes sama dengan database dev.');
  }
  return testUrl;
}
