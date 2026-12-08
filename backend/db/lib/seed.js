import bcrypt from 'bcryptjs';

import * as adminUsers from '../../src/repositories/admin-user.repo.js';
import * as products from '../../src/repositories/product.repo.js';
import * as questions from '../../src/repositories/question.repo.js';
import * as settings from '../../src/repositories/setting.repo.js';
import { INSTRUMENT_LIKERT_LABELS } from './instrument-60.js';
import { SEED_PRODUCTS, SEED_QUESTIONS } from './seed-data.js';

/** Cost bcrypt wajib sesuai AGENTS.md §6. */
export const BCRYPT_COST = 12;

export const DEFAULT_LABELS = { 1: 'Sangat tidak setuju', 6: 'Sangat setuju' };

function resolveCredentials(options) {
  const email = (options.adminEmail ?? process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = options.adminPassword ?? process.env.ADMIN_PASSWORD ?? '';
  if (email.length === 0) {
    throw new Error('ADMIN_EMAIL wajib diisi di environment sebelum seed.');
  }
  if (password.length < 10) {
    throw new Error('ADMIN_PASSWORD wajib diisi dan minimal 10 karakter sebelum seed.');
  }
  return { email, password };
}

/**
 * Seed idempoten: INSERT ... ON CONFLICT DO NOTHING, sehingga menjalankan ulang
 * tidak menduplikasi data dan tidak menimpa perubahan admin. Dijalankan dalam satu transaksi.
 */
export async function runSeed(client, options = {}) {
  const { email, password } = resolveCredentials(options);
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  await client.query('BEGIN');
  try {
    await settings.ensureDefaults(client);
    for (const q of SEED_QUESTIONS) {
      await questions.insertSeedQuestion(client, {
        ...q,
        labels: q.type === 'CHOICE' ? null : INSTRUMENT_LIKERT_LABELS,
      });
    }
    for (const p of SEED_PRODUCTS) {
      await products.insertSeedProduct(client, { ...p, fotoUrl: '/placeholder-product.svg' });
    }
    await adminUsers.insertIfMissing(client, { email, passwordHash, mustChangePassword: true });
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }

  return {
    questions: SEED_QUESTIONS.length,
    products: SEED_PRODUCTS.length,
    settings: 1,
    admins: 1,
  };
}
