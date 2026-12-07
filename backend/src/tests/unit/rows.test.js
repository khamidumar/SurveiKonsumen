import { describe, expect, it } from 'vitest';

import { camelRow, likePattern, toCamel } from '../../db/rows.js';

describe('rows helpers', () => {
  it('toCamel', () => {
    expect(toCamel('randomize_question_order')).toBe('randomizeQuestionOrder');
  });

  it('camelRow null-safe', () => {
    expect(camelRow(undefined)).toBeNull();
  });

  it('likePattern meng-escape wildcard dari input', () => {
    expect(likePattern('50%_a\\b')).toBe('%50\\%\\_a\\\\b%');
    expect(likePattern("' OR 1=1 --")).toBe("%' OR 1=1 --%");
  });
});
