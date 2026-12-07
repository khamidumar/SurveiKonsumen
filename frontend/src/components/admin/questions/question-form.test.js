import { describe, expect, it } from 'vitest';

import { emptyQuestionForm, moveItem, questionPayload } from './question-form.js';

describe('questionPayload', () => {
  it('kode hanya dikirim saat membuat; expectedValue null bila bukan attention check', () => {
    const form = { ...emptyQuestionForm(3), code: ' Q11 ', text: ' Teks ', expectedValue: '4' };
    expect(questionPayload(form, { editing: false })).toEqual({
      code: 'Q11',
      text: 'Teks',
      order: 3,
      isReverseCoded: false,
      isAttentionCheck: false,
      expectedValue: null,
      isActive: true,
      labels: { 1: 'Sangat tidak setuju', 6: 'Sangat setuju' },
    });
    const edit = questionPayload(
      { ...form, isAttentionCheck: true, label6: ' ' },
      { editing: true },
    );
    expect(edit.code).toBeUndefined();
    expect(edit.expectedValue).toBe(4);
    expect(edit.labels).toEqual({ 1: 'Sangat tidak setuju' });
  });
});

describe('moveItem', () => {
  it('memindahkan dan menomori ulang', () => {
    const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(moveItem(list, 2, 0)).toEqual([
      { id: 'c', order: 1 },
      { id: 'a', order: 2 },
      { id: 'b', order: 3 },
    ]);
  });
});
