import { describe, expect, it } from 'vitest';

import { startPreviewSchema } from '../src/validators/admin-preview.js';

describe('startPreviewSchema', () => {
  it('default START; menerima SURVEY dan SHOP', () => {
    expect(startPreviewSchema.parse({})).toEqual({ stage: 'START' });
    expect(startPreviewSchema.parse({ stage: 'SURVEY' })).toEqual({ stage: 'SURVEY' });
    expect(startPreviewSchema.parse({ stage: 'SHOP' })).toEqual({ stage: 'SHOP' });
  });

  it('menolak tahap lain dan kunci tambahan', () => {
    expect(startPreviewSchema.safeParse({ stage: 'DONE' }).success).toBe(false);
    expect(startPreviewSchema.safeParse({ stage: 'SHOP', x: 1 }).success).toBe(false);
  });
});
