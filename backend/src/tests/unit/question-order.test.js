import { describe, expect, it } from 'vitest';

import {
  ensureAttentionNotEdge,
  evaluateAttention,
  initialQuestionOrder,
  resolveQuestionSet,
  groupBySection,
} from '../../lib/question-order.js';

const qs = (codes, attention = []) =>
  codes.map((code) => ({ id: `id-${code}`, code, isAttentionCheck: attention.includes(code) }));

describe('ensureAttentionNotEdge', () => {
  it('memindahkan attention check dari posisi pertama dan terakhir', () => {
    const out = ensureAttentionNotEdge(qs(['A', 'B', 'C', 'D'], ['A', 'D']));
    expect(out[0].isAttentionCheck).toBe(false);
    expect(out[out.length - 1].isAttentionCheck).toBe(false);
    expect(out.map((x) => x.code).sort()).toEqual(['A', 'B', 'C', 'D']);
  });

  it('≤ 2 soal atau semua attention check: dibiarkan', () => {
    const two = qs(['A', 'B'], ['A']);
    expect(ensureAttentionNotEdge(two)).toBe(two);
    const all = qs(['A', 'B', 'C'], ['A', 'B', 'C']);
    expect(ensureAttentionNotEdge(all).map((x) => x.code)).toEqual(['A', 'B', 'C']);
  });
});

describe('initialQuestionOrder', () => {
  const list = qs(['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10'], ['Q9']);
  it('tanpa acak: urutan admin', () => {
    expect(initialQuestionOrder(list, { randomize: false, seed: 1 })).toEqual(
      list.map((x) => x.id),
    );
  });
  it('acak: deterministik per seed dan attention check tidak di pinggir', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const ids = initialQuestionOrder(list, { randomize: true, seed });
      expect(initialQuestionOrder(list, { randomize: true, seed })).toEqual(ids);
      expect(ids[0]).not.toBe('id-Q9');
      expect(ids[ids.length - 1]).not.toBe('id-Q9');
    }
  });
});

describe('resolveQuestionSet', () => {
  it('urutan beku dipakai apa adanya (minus soal terhapus), soal baru tidak ditambahkan', () => {
    const byId = new Map(qs(['A', 'B', 'C']).map((x) => [x.id, x]));
    expect(
      resolveQuestionSet({
        frozenIds: ['id-B', 'id-X', 'id-A'],
        initialIds: [],
        activeQuestions: [...byId.values()],
        byId,
      }),
    ).toEqual(['id-B', 'id-A']);
  });
  it('belum beku: urutan awal + soal aktif yang kodenya belum ada', () => {
    const active = qs(['A', 'B', 'C']);
    const byId = new Map(active.map((x) => [x.id, x]));
    expect(
      resolveQuestionSet({ frozenIds: null, initialIds: ['id-B'], activeQuestions: active, byId }),
    ).toEqual(['id-B', 'id-A', 'id-C']);
  });
});

describe('evaluateAttention', () => {
  const list = [
    { id: 'a', isAttentionCheck: true, expectedValue: 4 },
    { id: 'b', isAttentionCheck: false, expectedValue: null },
  ];
  it('null bila tidak ada attention check; true/false sesuai jawaban', () => {
    expect(evaluateAttention([list[1]], new Map())).toBeNull();
    expect(evaluateAttention(list, new Map([['a', { value: 4, otherText: null }]]))).toBe(true);
    expect(evaluateAttention(list, new Map([['a', { value: 3, otherText: null }]]))).toBe(false);
  });
});

describe('initialQuestionOrder per bagian', () => {
  const mk = (section, n, attentionAt = -1) =>
    Array.from({ length: n }, (_, i) => ({
      id: `${section}-${i}`,
      section,
      isAttentionCheck: i === attentionAt,
    }));
  const list = [...mk('A', 6), ...mk('B', 5, 0), ...mk('C', 7)];

  it('groupBySection mengelompokkan soal berurutan', () => {
    expect(groupBySection(list).map((g) => [g.section, g.items.length])).toEqual([
      ['A', 6],
      ['B', 5],
      ['C', 7],
    ]);
  });

  it('acak di dalam bagian, urutan bagian tetap, deterministik', () => {
    for (const seed of [1, 42, 99999]) {
      const ids = initialQuestionOrder(list, { randomize: true, seed });
      expect(initialQuestionOrder(list, { randomize: true, seed })).toEqual(ids);
      expect(ids.map((id) => id[0])).toEqual(list.map((q) => q.section));
      expect([...ids].sort()).toEqual(list.map((q) => q.id).sort());
      const sectionB = ids.slice(6, 11);
      expect(sectionB[0]).not.toBe('B-0');
      expect(sectionB[4]).not.toBe('B-0');
    }
  });

  it('satu bagian saja sama dengan perilaku lama', () => {
    const one = mk('X', 8);
    const plain = one.map((q) => ({ ...q, section: null }));
    expect(initialQuestionOrder(one, { randomize: true, seed: 7 })).toEqual(
      initialQuestionOrder(plain, { randomize: true, seed: 7 }),
    );
  });
});
