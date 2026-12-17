import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getMe } from '@/api/respondent.js';

import { activeSessionGuard } from './respondent-guard.js';

vi.mock('@/api/respondent.js', () => ({ getMe: vi.fn(), getPublicStatus: vi.fn() }));

const me = (status, nextRoute) => ({ respondent: { status }, nextRoute });
const httpError = (status) => Object.assign(new Error('x'), { status });

describe('activeSessionGuard', () => {
  beforeEach(() => {
    vi.mocked(getMe).mockReset();
  });

  it.each([
    ['SURVEYING', '/survei'],
    ['SHOPPING', '/belanja'],
  ])('%s yang belum selesai langsung dibawa ke %s', async (status, path) => {
    vi.mocked(getMe).mockResolvedValue(me(status, path));
    expect(await activeSessionGuard()).toEqual({ path, replace: true });
  });

  it('yang sudah selesai melihat halaman biasa', async () => {
    vi.mocked(getMe).mockResolvedValue(me('COMPLETED', '/selesai'));
    expect(await activeSessionGuard()).toBe(true);
  });

  it('tanpa sesi atau sesi kedaluwarsa: halaman biasa', async () => {
    vi.mocked(getMe).mockRejectedValue(httpError(401));
    expect(await activeSessionGuard()).toBe(true);
  });

  it('server tidak terjangkau: halaman publik tetap terbuka', async () => {
    vi.mocked(getMe).mockRejectedValue(httpError(500));
    expect(await activeSessionGuard()).toBe(true);
  });
});
