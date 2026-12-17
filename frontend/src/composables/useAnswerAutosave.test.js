import { beforeEach, describe, expect, it, vi } from 'vitest';

const calls = [];
let resolvers = [];
let failWith = null;
vi.mock('@/api/survey.js', () => ({
  saveSurveyAnswer: vi.fn(
    (questionId, answer) =>
      new Promise((resolve, reject) => {
        calls.push([questionId, answer]);
        if (failWith) reject(failWith);
        else resolvers.push(resolve);
      }),
  ),
}));

const { useAnswerAutosave } = await import('./useAnswerAutosave.js');
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  calls.length = 0;
  resolvers = [];
  failWith = null;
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

describe('useAnswerAutosave: sebelum submit', () => {
  async function failedSave(error) {
    vi.useFakeTimers();
    const autosave = useAnswerAutosave();
    failWith = error;
    const done = autosave.save('q9', { value: 5, otherText: null });
    await vi.runAllTimersAsync();
    expect(await done).toBe(false);
    vi.useRealTimers();
    failWith = null;
    calls.length = 0;
    return autosave;
  }

  it('jawaban yang gagal tersimpan dikirim ulang', async () => {
    const { settle, states } = await failedSave({ status: 0 });
    const settled = settle();
    await flush();
    expect(calls).toEqual([['q9', { value: 5, otherText: null }]]);
    resolvers.shift()();
    expect(await settled).toEqual([]);
    expect(states.q9).toBe('saved');
  });

  it('masih gagal: id soalnya dilaporkan', async () => {
    const { settle } = await failedSave({ status: 0 });
    vi.useFakeTimers();
    failWith = { status: 0 };
    const settled = settle();
    await vi.runAllTimersAsync();
    expect(await settled).toEqual(['q9']);
    vi.useRealTimers();
  });

  it('soal yang sudah dihapus (404) tidak menahan submit', async () => {
    const { settle } = await failedSave({ status: 404 });
    expect(await settle()).toEqual([]);
    expect(calls).toEqual([]);
  });
});
