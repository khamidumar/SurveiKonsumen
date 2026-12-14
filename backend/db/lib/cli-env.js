import dotenv from 'dotenv';

import { ENV_FILE } from '../../src/config/paths.js';

dotenv.config({ path: ENV_FILE, quiet: true });

export function requireDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL wajib diisi (lihat backend/.env.example).');
  return url;
}
