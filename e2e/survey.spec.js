import { expect, test } from '@playwright/test';

import { withTestDb } from './helpers/db.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  registerViaApi,
} from './helpers/respondent.js';

async function resetSurvey(id) {
  await withTestDb(async (db) => {
    await db.query('DELETE FROM answers WHERE respondent_id = $1', [id]);
    await db.query(
      `UPDATE respondents SET status = 'SURVEYING', survey_done_at = NULL, attention_passed = NULL,
              question_order = NULL WHERE id = $1`,
      [id],
    );
  });
}

test.describe('Survei Likert E2E', () => {
  let respondent;

  test.beforeAll(async ({ browser }) => {
    await withTestDb((db) =>
      db.query(
        'UPDATE settings SET survey_open = true, saldo_awal = 500000, randomize_question_order = false WHERE id = 1',
      ),
    );
    respondent = await registerViaApi(browser, { nama: 'Eka Survei Uji' });
  });

  test.afterAll(async () => {
    await deleteRespondent(respondent?.id);
  });

  for (const vp of [
    { name: 'mobile-360', width: 360, height: 740 },
    { name: 'desktop-1280', width: 1280, height: 800 },
  ]) {
    test(`alur survei @ ${vp.name}`, async ({ browser }) => {
      await resetSurvey(respondent.id);
      const context = await browser.newContext({ baseURL: E2E_BASE_URL });
      await context.addCookies(respondent.cookies);
      const page = await context.newPage();
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await page.goto('/survei');
      await expect(page.getByRole('heading', { name: 'Survei' })).toBeVisible();
      await expect(page.getByRole('radio').first()).toBeVisible({ timeout: 15_000 });
      await assertNoHorizontalScroll(page, vp.width);

      // Progress sticky tetap terlihat saat scroll.
      const progressText = page.getByText(/\d+\/\d+ terjawab/).first();
      await expect(progressText).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 600));
      await page.waitForTimeout(100);
      const box = await progressText.boundingBox();
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeLessThan(140);
      await page.evaluate(() => window.scrollTo(0, 0));

      const radios = page.getByRole('radio', { name: /^4\s*-/ });
      const count = await radios.count();
      expect(count).toBeGreaterThan(0);
      for (let i = 0; i < Math.min(3, count); i += 1) await radios.nth(i).click();
      await expect(page.getByText('Menyimpan...')).toHaveCount(0, { timeout: 10_000 });

      // Refresh: jawaban tetap ada.
      await page.reload();
      await expect(page.getByRole('radio', { name: /^4\s*-/ }).nth(0)).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expect(page.getByText('3/10 terjawab')).toBeVisible();

      // Submit belum lengkap: pesan, soal kosong ditandai, scroll ke soal kosong pertama.
      await page.getByRole('button', { name: 'Lanjut ke simulasi belanja' }).click();
      await expect(
        page.getByRole('alert').filter({ hasText: /Masih ada .* soal yang belum diisi/ }),
      ).toBeVisible();
      await expect(page).toHaveURL(/\/survei/);
      await expect(page.getByText('Soal ini belum diisi.')).toHaveCount(count - 3);
      const firstMissing = page.locator('[role="radiogroup"][aria-invalid="true"]').first();
      await expect(firstMissing).toBeInViewport({ timeout: 3000 });

      const cards = page.locator('section[data-question-id]');
      const cardCount = await cards.count();
      for (let i = 0; i < cardCount; i += 1) {
        await cards
          .nth(i)
          .getByRole('radio', { name: /^4\s*-/ })
          .click();
      }
      await expect(page.getByText('Menyimpan...')).toHaveCount(0, { timeout: 10_000 });

      await page.getByRole('button', { name: 'Lanjut ke simulasi belanja' }).click();
      await page.waitForURL('**/belanja', { timeout: 15_000 });
      await assertNoHorizontalScroll(page, vp.width);

      // Status sudah SHOPPING: /survei dialihkan ke /belanja.
      await page.goto('/survei');
      await expect(page).toHaveURL(/\/belanja$/);
      await context.close();
    });
  }

  test('keyboard: angka 1–6 dan panah memilih jawaban', async ({ browser }) => {
    await resetSurvey(respondent.id);
    const context = await browser.newContext({ baseURL: E2E_BASE_URL });
    await context.addCookies(respondent.cookies);
    const page = await context.newPage();
    await page.goto('/survei');
    const first = page.locator('section[data-question-id]').nth(0);
    await first.getByRole('radio', { name: /^1\s*-/ }).focus();
    await page.keyboard.press('5');
    await expect(first.getByRole('radio', { name: /^5\s*-/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await page.keyboard.press('ArrowRight');
    await expect(first.getByRole('radio', { name: /^6\s*-/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await context.close();
  });

  test('auto-advance nonaktif saat prefers-reduced-motion', async ({ browser }) => {
    await resetSurvey(respondent.id);
    const context = await browser.newContext({ baseURL: E2E_BASE_URL, reducedMotion: 'reduce' });
    await context.addCookies(respondent.cookies);
    const page = await context.newPage();
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/survei');
    await expect(page.getByRole('radio').first()).toBeVisible({ timeout: 15_000 });

    await page.evaluate(() => window.scrollTo(0, 0));
    const before = await page.evaluate(() => window.scrollY);
    await page
      .locator('section[data-question-id]')
      .nth(0)
      .getByRole('radio', { name: /^4\s*-/ })
      .click();
    await expect(page.getByText('Menyimpan...')).toHaveCount(0, { timeout: 10_000 });
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
    await context.close();
  });
});
