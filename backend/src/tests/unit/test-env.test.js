import { describe, expect, it } from 'vitest';

import { resolveTestDatabaseUrl } from '../test-env.js';

describe('resolveTestDatabaseUrl', () => {
  it('menolak bila DATABASE_URL_TEST kosong', () => {
    expect(() => resolveTestDatabaseUrl('postgresql://x/a', '')).toThrow(/wajib diisi/);
  });
  it('menolak bila sama dengan DATABASE_URL', () => {
    expect(() => resolveTestDatabaseUrl('postgresql://x/a', 'postgresql://x/a')).toThrow(
      /tidak boleh sama/,
    );
  });
  it('menolak nama database yang sama walau URL berbeda', () => {
    expect(() =>
      resolveTestDatabaseUrl('postgresql://u@localhost/a', 'postgresql://u@127.0.0.1/a'),
    ).toThrow(/Nama database/);
  });
  it('mengembalikan URL tes bila aman', () => {
    expect(resolveTestDatabaseUrl('postgresql://x/a', 'postgresql://x/a_test')).toBe(
      'postgresql://x/a_test',
    );
  });
});
