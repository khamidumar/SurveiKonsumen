import { describe, expect, it } from 'vitest';

import { likertLabel } from './likert.js';

describe('likertLabel', () => {
  it('memakai label soal bila ada, selain itu label bawaan', () => {
    expect(likertLabel({ 1: 'Tidak pernah' }, 1)).toBe('Tidak pernah');
    expect(likertLabel({ 1: 'Tidak pernah' }, 4)).toBe('Agak setuju');
    expect(likertLabel(null, 6)).toBe('Sangat setuju');
  });
});
