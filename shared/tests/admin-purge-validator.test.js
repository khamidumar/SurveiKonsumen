import { describe, expect, it } from 'vitest';

import { deleteRespondentsSchema } from '../src/validators/admin-purge.js';

const ID_A = '3f1c2b9e-6a4d-4c8e-9b1f-0a2d4e6f8a10';
const ID_B = '7a9d1e3c-5b2f-4d6a-8c0e-1f3b5d7a9c21';
const valid = { ids: [ID_A], confirmation: 'HAPUS', password: 'rahasia-admin' };
const ok = (v) => deleteRespondentsSchema.safeParse(v).success;

describe('deleteRespondentsSchema', () => {
  it('menerima satu atau beberapa id unik', () => {
    expect(ok(valid)).toBe(true);
    expect(ok({ ...valid, ids: [ID_A, ID_B] })).toBe(true);
  });

  it('menolak ids kosong, ganda, bukan uuid, atau lebih dari 100', () => {
    expect(ok({ ...valid, ids: [] })).toBe(false);
    expect(ok({ ...valid, ids: [ID_A, ID_A] })).toBe(false);
    expect(ok({ ...valid, ids: ['bukan-uuid'] })).toBe(false);
    const many = Array.from(
      { length: 101 },
      (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    );
    expect(ok({ ...valid, ids: many })).toBe(false);
  });

  it('menolak konfirmasi selain HAPUS, password kosong, dan field asing', () => {
    expect(ok({ ...valid, confirmation: 'hapus' })).toBe(false);
    expect(ok({ ...valid, password: '' })).toBe(false);
    expect(ok({ ...valid, extra: 1 })).toBe(false);
  });
});
