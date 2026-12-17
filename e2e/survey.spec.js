import { expect, test } from '@playwright/test';

import { withTestDb } from './helpers/db.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  registerViaApi,
} from './helpers/respondent.js';
import { answerVisiblePage, completeSurveyViaUi } from './helpers/survey.js';

/**
 * Instrumen 60 soal (seed) dengan halaman per bagian, maks 10 soal: Bagian A (12 soal) jadi
 * 6 + 6. Halaman 1 = soal 1–6: soal 1–3 pilihan ganda (F = opsi lain), soal 4–6 Likert.
 */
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

async function openSurvey(browser, respondent, options = {}) {
  const context = await browser.newContext({ baseURL: E2E_BASE_URL, ...options });
  await context.addCookies(respondent.cookies);
  const page = await context.newPage();
  return { context, page };
}

const cardByNumber = (page, n) =>
  page
    .locator('section[data-question-id]')
    .filter({ hasText: `Soal ${n}` })
    .first();

test.describe('Survei per halaman E2E', () => {
  let respondent;

  test.beforeAll(async ({ browser }) => {
    await withTestDb((db) =>
      db.query(
        `UPDATE settings SET survey_open = true, saldo_awal = 500000, randomize_question_order = false,
                pagination_mode = 'SECTION', questions_per_page = 10 WHERE id = 1`,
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
    test(`halaman, opsi lain, refresh, dan submit @ ${vp.name}`, async ({ browser }) => {
      await resetSurvey(respondent.id);
      const { context, page } = await openSurvey(browser, respondent);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await page.goto('/survei');
      await expect(page.getByRole('heading', { name: /^Halo, /, level: 1 })).toBeVisible();
      await expect(page.getByText('Halaman 1 dari 9')).toBeVisible({ timeout: 15_000 });
      // Judul bagian tidak ditampilkan ke responden (PRD v1.12); bagian hanya membagi halaman.
      await expect(page.getByText(/Bagian [A-F]:/)).toHaveCount(0);
      await expect(page.getByText('0 dari 60 soal terjawab')).toBeVisible();
      await expect(page.locator('section[data-question-id]')).toHaveCount(6);
      await expect(page.getByRole('button', { name: 'Kembali' })).toBeDisabled();
      await assertNoHorizontalScroll(page, vp.width);

      // Lanjut terhalang soal kosong: pesan, penanda, fokus ke soal kosong pertama.
      await cardByNumber(page, 4)
        .getByRole('radio', { name: /^4\s*-/ })
        .click();
      await page.getByRole('button', { name: 'Halaman berikutnya' }).click();
      await expect(page.getByRole('alert')).toHaveText(
        'Ada 5 soal di halaman ini yang belum diisi.',
      );
      await expect(page.getByText('Halaman 1 dari 9')).toBeVisible();
      await expect(page.getByText('Soal ini belum diisi.')).toHaveCount(5);
      await expect(cardByNumber(page, 1)).toBeInViewport();
      await expect(cardByNumber(page, 1).getByRole('radio').first()).toBeFocused();

      // Opsi F (lain): kolom teks muncul dan wajib diisi.
      const q1 = cardByNumber(page, 1);
      await q1.getByRole('radio', { name: /^F\. / }).click();
      const other = q1.getByLabel('Tuliskan jawaban lain Anda');
      await expect(other).toBeVisible();
      await expect(other).toBeFocused();
      await answerVisiblePage(page); // soal 2–6 (soal 1 ikut diubah ke A)
      await q1.getByRole('radio', { name: /^F\. / }).click();
      await page.getByRole('button', { name: 'Halaman berikutnya' }).click();
      await expect(q1.getByText('Jawaban lain wajib diisi.')).toBeVisible();
      await expect(other).toBeFocused();
      await other.fill('Melihat garansi resmi');
      await expect(q1.getByText('Tersimpan')).toBeVisible({ timeout: 10_000 });
      await assertNoHorizontalScroll(page, vp.width);

      await page.getByRole('button', { name: 'Halaman berikutnya' }).click();
      await expect(page.getByText('Halaman 2 dari 9')).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Soal di halaman ini' })).toBeFocused();
      await expect(page.getByText(/Bagian [A-F]:|\(lanjutan\)/)).toHaveCount(0);
      await expect(page.getByText('6 dari 60 soal terjawab')).toBeVisible();

      // Refresh: kembali ke halaman 2; Kembali menampilkan jawaban dan isian lain.
      await page.reload();
      await expect(page.getByText('Halaman 2 dari 9')).toBeVisible({ timeout: 15_000 });
      await page.getByRole('button', { name: 'Kembali' }).click();
      await expect(page.getByText('Halaman 1 dari 9')).toBeVisible();
      await expect(cardByNumber(page, 1).getByRole('radio', { name: /^F\. / })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expect(cardByNumber(page, 1).getByLabel('Tuliskan jawaban lain Anda')).toHaveValue(
        'Melihat garansi resmi',
      );

      await page.getByRole('button', { name: 'Halaman berikutnya' }).click();
      await completeSurveyViaUi(page);
      await assertNoHorizontalScroll(page, vp.width);

      const { rows } = await withTestDb((db) =>
        db.query(
          `SELECT a.value, a.other_text FROM answers a JOIN questions q ON q.id = a.question_id
            WHERE a.respondent_id = $1 AND q.code = 'V01_1'`,
          [respondent.id],
        ),
      );
      expect(rows[0]).toEqual({ value: 6, other_text: 'Melihat garansi resmi' });

      // Status sudah SHOPPING: /survei dialihkan ke /belanja.
      await page.goto('/survei');
      await expect(page).toHaveURL(/\/belanja$/);
      await context.close();
    });
  }

  test('keyboard: angka/panah untuk Likert, huruf/panah untuk pilihan ganda', async ({
    browser,
  }) => {
    await resetSurvey(respondent.id);
    const { context, page } = await openSurvey(browser, respondent);
    await page.goto('/survei');

    const likert = cardByNumber(page, 4);
    await likert.getByRole('radio', { name: /^1\s*-/ }).focus();
    await page.keyboard.press('5');
    await expect(likert.getByRole('radio', { name: /^5\s*-/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await page.keyboard.press('ArrowRight');
    await expect(likert.getByRole('radio', { name: /^6\s*-/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    const choice = cardByNumber(page, 2);
    await choice.getByRole('radio').first().focus();
    await page.keyboard.press('c');
    const optionC = choice.getByRole('radio', { name: /^C\. / });
    await expect(optionC).toHaveAttribute('aria-checked', 'true');
    await expect(optionC).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(choice.getByRole('radio', { name: /^D\. / })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await context.close();
  });

  test('jawaban yang gagal tersimpan menahan submit, lalu terkirim ulang saat koneksi pulih', async ({
    browser,
  }) => {
    await resetSurvey(respondent.id);
    const { context, page } = await openSurvey(browser, respondent);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/survei');
    await expect(page.getByText('Halaman 1 dari 9')).toBeVisible({ timeout: 15_000 });
    for (let n = 1; n < 9; n += 1) {
      await answerVisiblePage(page);
      await page.getByRole('button', { name: 'Halaman berikutnya' }).click();
      await expect(page.getByText(`Halaman ${n + 1} dari 9`)).toBeVisible();
    }
    await answerVisiblePage(page);
    await expect(page.getByText('Menyimpan...')).toHaveCount(0, { timeout: 15_000 });

    const likert = page
      .locator('section[data-question-id]')
      .filter({ has: page.getByRole('radio', { name: /^4\s*-/ }) })
      .last();
    const questionId = await likert.getAttribute('data-question-id');
    await page.route('**/api/survey/answers/**', (route) => route.abort('failed'));
    await likert.getByRole('radio', { name: /^2\s*-/ }).click();
    const finish = page.getByRole('button', { name: 'Lanjut ke simulasi belanja' });
    await finish.click();
    await expect(page.getByRole('alert')).toContainText('Ada jawaban yang belum tersimpan.', {
      timeout: 20_000,
    });
    await expect(page).toHaveURL(/\/survei$/);

    await page.unroute('**/api/survey/answers/**');
    await finish.click();
    await page.waitForURL('**/simulasi', { timeout: 15_000 });
    const { rows } = await withTestDb((db) =>
      db.query('SELECT value FROM answers WHERE respondent_id = $1 AND question_id = $2', [
        respondent.id,
        questionId,
      ]),
    );
    expect(rows[0].value).toBe(2);
    await context.close();
  });

  test('auto-advance nonaktif saat prefers-reduced-motion', async ({ browser }) => {
    await resetSurvey(respondent.id);
    const { context, page } = await openSurvey(browser, respondent, { reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/survei');
    await expect(page.getByRole('radio').first()).toBeVisible({ timeout: 15_000 });

    await page.evaluate(() => window.scrollTo(0, 0));
    const before = await page.evaluate(() => window.scrollY);
    await cardByNumber(page, 1).getByRole('radio').first().click();
    await expect(page.getByText('Menyimpan...')).toHaveCount(0, { timeout: 10_000 });
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
    await context.close();
  });
});
