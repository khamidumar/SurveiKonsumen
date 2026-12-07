/** Nama database yang boleh dikosongkan/diisi data demo oleh skrip dev. */
export const RESETTABLE_DATABASES = ['survei_v2', 'survei_v2_test'];

export function databaseName(connectionString) {
  try {
    return new URL(connectionString).pathname.replace(/^\//, '').split('?')[0];
  } catch {
    return '';
  }
}

/** Tolak operasi destruktif di produksi atau pada database selain milik aplikasi ini. */
export function assertResettableDatabase(connectionString, nodeEnv = process.env.NODE_ENV) {
  if (nodeEnv === 'production') {
    throw new Error('Operasi ini ditolak saat NODE_ENV=production.');
  }
  const name = databaseName(connectionString);
  if (!RESETTABLE_DATABASES.includes(name)) {
    throw new Error(
      `Database "${name || '(tidak terbaca)'}" tidak diizinkan. Hanya: ${RESETTABLE_DATABASES.join(', ')}.`,
    );
  }
  return name;
}
