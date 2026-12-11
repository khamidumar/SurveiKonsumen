import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { expectNoContrastViolations, VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  registerViaApi,
} from './helpers/respondent.js';

let respondent = null;
let kode = '';

test.describe('Admin: dashboard (tren, tahap, kualitas, belanja)', () => {
  test.beforeAll(async ({ browser }) => {
    await withTestDb((db) => db.query('UPDATE settings SET survey_open = true WHERE id = 1'));
    respondent = await registerViaApi(browser, { nama: 'Dina Dashuji' });
    const seq = await withTestDb(async (db) => {
      const { rows } = await db.query(
        'UPDATE respondents SET attention_passed = false WHERE id = $1 RETURNING seq',
        [respondent.id],
      );
      return rows[0].seq;
    });
    kode = `R-${String(seq).padStart(5, '0')}`;
  });

  test.afterAll(async () => {
    if (respondent) await deleteRespondent(respondent.id);
  });

  for (const vp of VIEWPORTS) {
    for (const theme of ['light', 'dark']) {
      test(`panel tampil, 30 hari, tautan tinjau @ ${vp.name} ${theme}`, async ({
        browser,
        page,
      }) => {
        await page
          .context()
          .addCookies([
            ...(await loginAdminCookies(browser)),
            { name: 'admin_theme', value: theme, url: `${E2E_BASE_URL}/admin` },
          ]);
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/admin');

        const daily = page.getByRole('region', { name: 'Responden per hari' });
        await expect(daily.getByTestId('daily-chart')).toBeVisible();
        const fourteen = daily.getByRole('button', { name: '14 hari' });
        const thirty = daily.getByRole('button', { name: '30 hari' });
        await expect(fourteen).toHaveAttribute('aria-pressed', 'true');
        await expect(daily.locator('table tbody tr')).toHaveCount(14);
        await thirty.click();
        await expect(thirty).toHaveAttribute('aria-pressed', 'true');
        await expect(daily.locator('table tbody tr')).toHaveCount(30);

        const funnel = page.getByRole('region', { name: 'Tahap pengisian' });
        await expect(funnel.getByText('Selesai survei')).toBeVisible();
        await expect(funnel.getByText('Checkout')).toBeVisible();

        const shopping = page.getByRole('region', { name: 'Hasil belanja' });
        await expect(
          shopping.getByTestId('shopping-facts').or(shopping.getByText('Belum ada yang checkout')),
        ).toBeVisible();

        await assertNoHorizontalScroll(page, vp.width);
        await expectNoContrastViolations(page);

        const row = page
          .getByRole('region', { name: 'Perlu ditinjau' })
          .getByRole('link', { name: new RegExp(kode) });
        await expect(row).toContainText('Gagal cek perhatian');
        await row.click();
        await expect(page).toHaveURL(new RegExp(`/admin/responden/${respondent.id}$`));
      });
    }
  }
  test('grafik harian: sumbu bilangan bulat, titik terbatas, panah keyboard memunculkan angka @ 1280', async ({
    browser,
    page,
  }) => {
    await page.context().addCookies(await loginAdminCookies(browser));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/admin');

    const daily = page.getByRole('region', { name: 'Responden per hari' });
    const chart = daily.getByTestId('daily-chart');
    await expect(chart).toBeVisible();

    // Sumbu hitungan: tidak ada angka desimal seperti "2,5".
    const yLabels = await chart.locator('svg text').allTextContents();
    expect(yLabels.filter((t) => /^\d+[.,]\d+$/.test(t.trim()))).toEqual([]);
    // Titik data hanya di puncak dan hari aktif, bukan di setiap hari.
    expect(await chart.locator('svg circle').count()).toBeLessThanOrEqual(1);

    await chart.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(chart.getByText(/Daftar \d+ · Selesai \d+/)).toBeVisible();
    await expect(daily.getByRole('status')).toContainText(/daftar \d+, selesai \d+/);
    await page.keyboard.press('Escape');
    await expect(chart.getByText(/Daftar \d+ · Selesai \d+/)).toHaveCount(0);
  });
});
