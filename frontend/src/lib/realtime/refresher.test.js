import { describe, expect, it, vi } from 'vitest';

import { createRefresher } from './refresher.js';

function harness() {
  const listeners = new Set();
  const doc = {
    hidden: false,
    addEventListener: (_, fn) => listeners.add(fn),
    removeEventListener: (_, fn) => listeners.delete(fn),
  };
  const queryClient = { invalidateQueries: vi.fn() };
  const keys = () => queryClient.invalidateQueries.mock.calls.map(([f]) => f.queryKey[0]);
  const show = () => {
    doc.hidden = false;
    listeners.forEach((fn) => fn());
  };
  return { doc, queryClient, keys, show, listeners };
}

describe('penyegaran data admin', () => {
  it('perubahan responden menyegarkan dashboard, daftar, detail, pratinjau, dan soal', () => {
    const h = harness();
    createRefresher(h.queryClient, h.doc).push(['respondents']);
    expect(h.keys()).toEqual([
      'admin-stats',
      'admin-stats-profile',
      'admin-respondents',
      'admin-respondent',
      'admin-preview-respondents',
      'admin-questions',
    ]);
  });

  it('halaman pengaturan tidak pernah disegarkan (isian belum disimpan aman)', () => {
    const h = harness();
    createRefresher(h.queryClient, h.doc).push(['settings']);
    expect(h.keys()).toEqual(['admin-stats']);
  });

  it('kunci yang sama dari beberapa topik hanya disegarkan sekali', () => {
    const h = harness();
    createRefresher(h.queryClient, h.doc).push(['respondents', 'questions']);
    expect(h.keys()).toHaveLength(new Set(h.keys()).size);
  });

  it('tab tersembunyi: ditunda sampai tab dibuka lagi', () => {
    const h = harness();
    const refresher = createRefresher(h.queryClient, h.doc);
    h.doc.hidden = true;
    refresher.push(['products']);
    refresher.push(['admins']);
    expect(h.keys()).toEqual([]);
    h.show();
    expect(h.keys()).toEqual(['admin-products', 'admin-users']);
  });

  it('dispose melepas pendengar', () => {
    const h = harness();
    createRefresher(h.queryClient, h.doc).dispose();
    expect(h.listeners.size).toBe(0);
  });
});
