import { beforeEach, describe, expect, it, vi } from 'vitest';

const calls = [];
let resolvers = [];
vi.mock('@/api/survey.js', () => ({
  saveSurveyAnswer: vi.fn(
    (questionId, answer) =>
      new Promise((resolve) => {
        calls.push([questionId, answer]);
        resolvers.push(resolve);
      }),
  ),
}));

const { useAnswerAutosave } = await import('./useAnswerAutosave.js');
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  calls.length = 0;
  resolvers = [];
});

describe('useAnswerAutosave', () => {
  it('satu permintaan per soal; perubahan selama berjalan digabung, yang terakhir menang', async () => {
    const { save, idle, states } = useAnswerAutosave();
    save('q1', { value: 6, otherText: null });
    save('q1', { value: 6, otherText: 'Ci' });
    save('q1', { value: 6, otherText: 'Cicilan' });
    expect(calls).toEqual([['q1', { value: 6, otherText: null }]]);
    expect(states.q1).toBe('saving');

    resolvers.shift()();
    await flush();
    expect(calls[1]).toEqual(['q1', { value: 6, otherText: 'Cicilan' }]);
    expect(calls).toHaveLength(2);

    const done = idle();
    resolvers.shift()();
    await done;
    expect(states.q1).toBe('saved');
  });

  it('simpanan setelah antrean selesai memulai permintaan baru', async () => {
    const { save } = useAnswerAutosave();
    const first = save('q2', { value: 1 });
    resolvers.shift()();
    await first;
    save('q2', { value: 2 });
    expect(calls.map(([, a]) => a.value)).toEqual([1, 2]);
  });
});
