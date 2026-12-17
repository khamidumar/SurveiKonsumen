import { expect, test } from '@playwright/test';

import { VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  fillRegistration,
  registerViaApi,
  setRespondentStatus,
  setSurveyOpen,
} from './helpers/respondent.js';
import { answerVisiblePage } from './helpers/survey.js';

const nextButton = (page) => page.getByRole('button', { name: 'Halaman berikutnya' });
const overlay = (page) => page.getByTestId('stamp-overlay');

test.describe('Tema Stempel responden', () => {
  test.beforeAll(async () => {
    await setSurveyOpen(true);
    await withTestDb((db) =>
      db.query(
        `UPDATE settings SET pagination_mode = 'SECTION', questions_per_page = 10 WHERE id = 1`,
      ),
    );
  });

  test('tema hanya dipakai di halaman responden', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/theme-stamp/);
    await page.goto('/admin/login');
    await expect(page.getByRole('heading', { name: 'Masuk ke panel admin' })).toBeVisible();
    await expect(page.locator('html')).not.toHaveClass(/theme-stamp/);
  });

  for (const vp of VIEWPORTS) {
    test(`cap SAH muncul per kolom yang sudah terisi @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/mulai');
      await expect(page.getByTestId('field-stamp')).toHaveCount(0);
      await fillRegistration(page, { nama: 'Cap Sah' });
      await page.getByLabel('Nama lengkap').blur();
      await expect(page.getByTestId('field-stamp')).toHaveCount(5);
      await assertNoHorizontalScroll(page, vp.width);
    });

    test(`survei: BERES sekali di tengah, TUNTAS di akhir @ ${vp.name}`, async ({
      browser,
      page,
      context,
    }) => {
      test.setTimeout(120_000);
      const r = await registerViaApi(browser, {
        nama: vp.width === 360 ? 'Stempel Uji Ponsel' : 'Stempel Uji Desktop',
      });
      try {
        await setRespondentStatus(r.id, 'SURVEYING');
        await context.addCookies(r.cookies);
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/survei');
        await expect(page.getByText('Halaman 1 dari 9')).toBeVisible({ timeout: 15_000 });

        for (let n = 1; n <= 8; n += 1) {
          await answerVisiblePage(page);
          await expect(page.getByText('Menyimpan...')).toHaveCount(0, { timeout: 15_000 });
          await nextButton(page).click();
          await expect(page.getByText(`Halaman ${n + 1} dari 9`)).toBeVisible();
          if (n === 4) {
            await expect(overlay(page)).toContainText('Setengah jalan');
            await overlay(page).click();
          }
          await expect(overlay(page)).toHaveCount(0);
        }

        // Kembali lalu lewati halaman tengah lagi: stempelnya tidak diputar ulang.
        for (let n = 9; n > 4; n -= 1) {
          await page.getByRole('button', { name: 'Kembali' }).click();
          await expect(page.getByText(`Halaman ${n - 1} dari 9`)).toBeVisible();
        }
        await nextButton(page).click();
        await expect(page.getByText('Halaman 5 dari 9')).toBeVisible();
        await expect(overlay(page)).toHaveCount(0);
        for (let n = 5; n <= 8; n += 1) {
          await nextButton(page).click();
          await expect(page.getByText(`Halaman ${n + 1} dari 9`)).toBeVisible();
        }

        await answerVisiblePage(page);
        await page.getByRole('button', { name: 'Lanjut ke simulasi belanja' }).click();
        await expect(overlay(page)).toContainText('semua soal terjawab', { timeout: 15_000 });
        await expect(page).toHaveURL(/\/simulasi$/, { timeout: 10_000 });
        await assertNoHorizontalScroll(page, vp.width);
      } finally {
        await deleteRespondent(r.id);
      }
    });
  }

  test('tombol skala di HP minimal 44 x 48 px', async ({ browser, page, context }) => {
    const r = await registerViaApi(browser, { nama: 'Stempel Ukuran' });
    try {
      await setRespondentStatus(r.id, 'SURVEYING');
      await context.addCookies(r.cookies);
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto('/survei');
      await expect(page.getByText('Halaman 1 dari 9')).toBeVisible({ timeout: 15_000 });
      const radio = page.getByRole('radio', { name: /^[1-6]\s*-/ });
      expect(await radio.count()).toBeGreaterThanOrEqual(6);
      const boxes = await radio.evaluateAll((els) =>
        els.map((el) => {
          const box = el.getBoundingClientRect();
          return { width: box.width, height: box.height };
        }),
      );
      expect(Math.min(...boxes.map((b) => b.width))).toBeGreaterThanOrEqual(44);
      expect(Math.min(...boxes.map((b) => b.height))).toBeGreaterThanOrEqual(48);
      await assertNoHorizontalScroll(page, 360);
    } finally {
      await deleteRespondent(r.id);
    }
  });

  test('label tahap Belanja tidak tertutup kode lanjut di HP', async ({
    browser,
    page,
    context,
  }) => {
    const r = await registerViaApi(browser, { nama: 'Stempel Kepala' });
    try {
      await setRespondentStatus(r.id, 'SHOPPING');
      await context.addCookies(r.cookies);
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto('/simulasi');
      const label = page.locator('header li[aria-current="step"]');
      const badge = page.getByRole('button', { name: 'Salin kode lanjut' }).locator('..');
      await expect(label).toContainText('Belanja');
      const labelBox = await label.boundingBox();
      const badgeBox = await badge.boundingBox();
      expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(badgeBox.x);
      expect(badgeBox.x + badgeBox.width).toBeLessThanOrEqual(360);
    } finally {
      await deleteRespondent(r.id);
    }
  });

  for (const vp of VIEWPORTS) {
    test(`struk menampilkan cap LUNAS tanpa geser samping @ ${vp.name}`, async ({
      browser,
      page,
      context,
    }) => {
      const r = await registerViaApi(browser, { nama: 'Stempel Struk' });
      try {
        await setRespondentStatus(r.id, 'COMPLETED');
        await withTestDb((db) =>
          db.query(
            `INSERT INTO orders (respondent_id, saldo_awal, total_belanja, sisa_saldo, jumlah_item)
             VALUES ($1, 500000, 0, 500000, 0)`,
            [r.id],
          ),
        );
        await context.addCookies(r.cookies);
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/selesai');
        await expect(page.getByTestId('stamp-lunas')).toBeVisible();
        await assertNoHorizontalScroll(page, vp.width);
      } finally {
        await withTestDb((db) => db.query('DELETE FROM orders WHERE respondent_id = $1', [r.id]));
        await deleteRespondent(r.id);
      }
    });
  }
});
