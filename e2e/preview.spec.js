import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { expectNoContrastViolations, VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import { assertNoHorizontalScroll, fillRegistration, setSurveyOpen } from './helpers/respondent.js';
import { completeSurveyViaUi } from './helpers/survey.js';

const INTERACTIVE = 'button, a[href], input, select, textarea, [role="radio"]';

/** Penanda pratinjau tidak boleh menutupi kontrol responden yang terlihat (FR-A-53). */
async function expectPillCoversNothing(page) {
  const pill = page.getByTestId('preview-pill');
  await expect(pill).toBeVisible();
  const overlaps = await page.evaluate((selector) => {
    const pillEl = document.querySelector('[data-testid="preview-pill"]');
    const p = pillEl.getBoundingClientRect();
    const hits = [];
    for (const el of document.querySelectorAll(selector)) {
      if (pillEl.contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      const intersects =
        r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top;
      if (intersects) hits.push(el.outerHTML.slice(0, 80));
    }
    return hits;
  }, INTERACTIVE);
  expect(overlaps).toEqual([]);
}

async function exitPreview(page, vp) {
  if (vp.width < 1024) await page.getByTestId('preview-strip').click();
  else await expect(page.getByTestId('preview-strip')).toBeHidden();
  await page.getByTestId('preview-exit').click();
  await page.waitForURL('**/admin/pratinjau');
}

test.describe('Pratinjau responden (R10)', () => {
  test.beforeAll(async () => {
    await withTestDb((db) =>
      db.query('UPDATE settings SET saldo_awal = 2000000, max_qty_per_product = 5 WHERE id = 1'),
    );
  });

  test.afterAll(async () => {
    await withTestDb((db) => db.query('DELETE FROM respondents WHERE is_preview = true'));
    await setSurveyOpen(true);
  });

  for (const vp of VIEWPORTS) {
    test(`alur penuh pratinjau saat survei ditutup, keluar, lalu hapus @ ${vp.name}`, async ({
      browser,
    }) => {
      test.setTimeout(120_000);
      await setSurveyOpen(false);
      const context = await browser.newContext({
        baseURL: E2E_BASE_URL,
        viewport: { width: vp.width, height: vp.height },
      });
      await context.addCookies(await loginAdminCookies(browser));
      const page = await context.newPage();
      page.on('dialog', (dialog) => dialog.accept());
      const nama = vp.width < 1024 ? 'Uji Pratinjau Ponsel' : 'Uji Pratinjau Desktop';

      await page.goto('/admin/pratinjau');
      await expect(page.getByRole('heading', { name: 'Pratinjau Responden' })).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);
      await page.getByRole('button', { name: 'Mulai pratinjau', exact: true }).click();

      // Data diri: survei ditutup tetapi pratinjau boleh mendaftar.
      await page.waitForURL('**/mulai');
      await expectPillCoversNothing(page);
      await fillRegistration(page, { nama });
      await page.getByRole('button', { name: /Simpan dan lanjut/ }).click();
      await expect(page.getByText('Data tersimpan')).toBeVisible();
      await page.getByRole('button', { name: 'Lanjut ke survei' }).click();
      await page.waitForURL('**/petunjuk');
      await page.getByRole('button', { name: 'Lanjut ke survei' }).click();

      // Survei.
      await page.waitForURL('**/survei');
      await expect(page.getByRole('radio').first()).toBeVisible({ timeout: 15_000 });
      await expectPillCoversNothing(page);
      await completeSurveyViaUi(page);

      // Belanja: tambah satu produk lalu checkout.
      const cards = page.locator('article[data-product-kode]');
      await expect(cards.first()).toBeVisible();
      await expectPillCoversNothing(page);
      await cards
        .first()
        .getByRole('button', { name: /^Tambah/ })
        .click();
      await page.getByRole('button', { name: /^Keranjang 1 barang/ }).click();
      const sheet = page.getByRole('dialog', { name: 'Keranjang' });
      await sheet.getByRole('button', { name: 'Selesaikan pembelian' }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: 'Ya, selesaikan' }).click();

      // Struk.
      await page.waitForURL('**/selesai', { timeout: 15_000 });
      await expect(page.getByRole('heading', { name: /^Terima kasih/, level: 1 })).toBeVisible();
      await expectPillCoversNothing(page);
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);

      const { rows } = await withTestDb((db) =>
        db.query('SELECT is_preview, status FROM respondents WHERE nama = $1', [nama]),
      );
      expect(rows).toEqual([{ is_preview: true, status: 'COMPLETED' }]);

      // Keluar: kembali ke menu Pratinjau, cookie pratinjau dan sesi responden hilang.
      await exitPreview(page, vp);
      const names = (await context.cookies()).map((c) => c.name);
      expect(names).not.toContain('preview_mode');
      expect(names).not.toContain('rid');
      const list = page.getByTestId('preview-list');
      await expect(list.getByText(nama)).toBeVisible();
      await expectNoContrastViolations(page);

      // Tidak muncul di daftar responden asli.
      await page.goto('/admin/responden');
      await expect(page.getByRole('heading', { name: 'Data Responden' })).toBeVisible();
      await expect(page.getByText(nama)).toHaveCount(0);

      // Hapus data pratinjau.
      await page.goto('/admin/pratinjau');
      const purgeButton = page.getByRole('button', { name: 'Hapus data pratinjau' });
      await expect(purgeButton).toBeDisabled();
      await page.getByLabel(/untuk konfirmasi/).fill('HAPUS');
      await purgeButton.click();
      await expect(page.getByText(/responden pratinjau dihapus/)).toBeVisible();
      await expect(page.getByText(/Belum ada pratinjau/)).toBeVisible();
      await context.close();
    });

    test(`mulai langsung di Survei lalu di Belanja @ ${vp.name}`, async ({ browser }) => {
      const context = await browser.newContext({
        baseURL: E2E_BASE_URL,
        viewport: { width: vp.width, height: vp.height },
      });
      await context.addCookies(await loginAdminCookies(browser));
      const page = await context.newPage();

      await page.goto('/admin/pratinjau');
      await expect(page.getByRole('radio', { name: /^Data diri/ })).toBeChecked();
      await page.getByRole('radio', { name: /^Survei/ }).click();
      await expect(page.getByText(/diisi otomatis atas nama "Pratinjau Admin"/)).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);
      await page.getByRole('button', { name: 'Mulai pratinjau', exact: true }).click();
      await page.waitForURL('**/survei');
      await expect(page.getByRole('heading', { name: 'Halo, Pratinjau', level: 1 })).toBeVisible();
      await expectPillCoversNothing(page);
      await exitPreview(page, vp);

      await page.getByRole('radio', { name: /^Belanja/ }).click();
      await page.getByRole('button', { name: 'Mulai pratinjau', exact: true }).click();
      await page.waitForURL('**/belanja');
      await expect(page.getByRole('heading', { name: 'Simulasi Belanja' })).toBeVisible();
      await expect(page.getByRole('button', { name: /Keranjang/ }).first()).toBeVisible();
      await exitPreview(page, vp);

      const rows = await withTestDb(async (db) => {
        const res = await db.query(
          `SELECT status FROM respondents
            WHERE is_preview = true AND nama = 'Pratinjau Admin' ORDER BY seq DESC LIMIT 2`,
        );
        return res.rows.map((r) => r.status);
      });
      expect(rows).toEqual(['SHOPPING', 'SURVEYING']);
      await context.close();
    });
  }
});
