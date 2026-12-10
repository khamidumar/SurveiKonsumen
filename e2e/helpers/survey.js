import { expect } from '@playwright/test';

const pageLabel = (page) => page.getByText(/^Halaman \d+ dari \d+$/);

async function currentPageNumber(page) {
  const text = await pageLabel(page).textContent();
  return Number(/Halaman (\d+)/.exec(text)[1]);
}

/** Isi semua soal di halaman yang tampil: Likert = 4, pilihan ganda = opsi A. */
export async function answerVisiblePage(page) {
  const cards = page.locator('section[data-question-id]');
  const count = await cards.count();
  for (let i = 0; i < count; i += 1) {
    const card = cards.nth(i);
    const likert = card.getByRole('radio', { name: /^4\s*-/ });
    if ((await likert.count()) > 0) await likert.click();
    else await card.getByRole('radio').first().click();
  }
}

/**
 * Jawab semua halaman survei dari halaman yang sedang tampil sampai melewati halaman pengantar simulasi dan tiba di /belanja.
 * Dipakai alur penuh (belanja, pratinjau); rincian perilaku halaman diuji di survey.spec.js.
 */
export async function completeSurveyViaUi(page) {
  await expect(page.locator('section[data-question-id]').first()).toBeVisible({
    timeout: 15_000,
  });
  for (let guard = 0; guard < 40; guard += 1) {
    await answerVisiblePage(page);
    const finish = page.getByRole('button', { name: 'Lanjut ke simulasi belanja' });
    if (await finish.isVisible()) {
      await finish.click();
      await page.waitForURL('**/simulasi', { timeout: 15_000 });
      await page.getByRole('button', { name: 'Mulai belanja' }).click();
      await page.waitForURL('**/belanja', { timeout: 15_000 });
      return;
    }
    const before = await currentPageNumber(page);
    await page.getByRole('button', { name: 'Halaman berikutnya' }).click();
    await expect(pageLabel(page)).toHaveText(new RegExp(`^Halaman ${before + 1} dari`));
  }
  throw new Error('Survei tidak selesai setelah 40 halaman.');
}
