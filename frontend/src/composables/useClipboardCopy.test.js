import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useClipboardCopy } from './useClipboardCopy.js';

const toastError = vi.fn();
vi.mock('vue-sonner', () => ({ toast: { error: (...args) => toastError(...args) } }));

function setSecure(value) {
  Object.defineProperty(window, 'isSecureContext', { value, configurable: true });
}
function setClipboard(value) {
  Object.defineProperty(navigator, 'clipboard', { value, configurable: true });
}

describe('useClipboardCopy', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    toastError.mockReset();
    document.body.innerHTML = '';
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('memakai Clipboard API di secure context, lalu menurunkan penanda setelah 2 detik', async () => {
    setSecure(true);
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const { copied, copy } = useClipboardCopy();

    await copy('AV5K-BZKN');

    expect(writeText).toHaveBeenCalledWith('AV5K-BZKN');
    expect(copied.value).toBe(true);
    vi.advanceTimersByTime(2000);
    expect(copied.value).toBe(false);
  });

  it('tanpa Clipboard API (HTTP di HP): memakai execCommand dan membersihkan textarea', async () => {
    setSecure(false);
    setClipboard(undefined);
    const exec = vi.fn().mockReturnValue(true);
    document.execCommand = exec;
    const { copied, failed, copy } = useClipboardCopy();

    await copy('AV5K-BZKN');

    expect(exec).toHaveBeenCalledWith('copy');
    expect(copied.value).toBe(true);
    expect(failed.value).toBe(false);
    expect(document.querySelector('textarea')).toBeNull();
    expect(toastError).not.toHaveBeenCalled();
  });

  it('Clipboard API menolak: jatuh ke execCommand', async () => {
    setSecure(true);
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error('NotAllowedError')) });
    document.execCommand = vi.fn().mockReturnValue(true);
    const { copied, copy } = useClipboardCopy();

    await copy('AV5K-BZKN');

    expect(copied.value).toBe(true);
  });

  it('kedua jalur gagal: tidak diam, memberi tahu pengguna', async () => {
    setSecure(false);
    setClipboard(undefined);
    document.execCommand = vi.fn().mockReturnValue(false);
    const { copied, failed, copy } = useClipboardCopy();

    await copy('AV5K-BZKN');

    expect(copied.value).toBe(false);
    expect(failed.value).toBe(true);
    expect(toastError).toHaveBeenCalledTimes(1);
    expect(document.querySelector('textarea')).toBeNull();
  });
});
