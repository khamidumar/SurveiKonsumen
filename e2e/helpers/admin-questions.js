import { expect } from '@playwright/test';

/**
 * Daftar soal dibagi 20 per halaman. Soal baru ada di urutan terakhir, jadi tes yang
 * mencarinya perlu pindah ke halaman terakhir.
 */
export async function goToLastQuestionPage(page) {
  const next = page.getByRole('button', { name: 'Berikutnya' });
  await expect(next).toBeVisible();
  while (await next.isEnabled()) await next.click();
}
