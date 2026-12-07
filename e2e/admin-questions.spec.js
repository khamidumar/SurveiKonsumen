import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { withTestDb } from './helpers/db.js';
import { assertNoHorizontalScroll } from './helpers/respondent.js';

async function cleanup() {
  await withTestDb((db) => db.query(`DELETE FROM questions WHERE code LIKE 'EQ%'`));
}

test.describe('Admin: manajemen soal', () => {
  test.beforeAll(cleanup);
  test.afterAll(async () => {
    await cleanup();
    // Kembalikan urutan seed Q01..Q10 = 1..10.
    await withTestDb((db) =>
      db.query(
        `UPDATE questions SET sort_order = substring(code from 2)::int
          WHERE code ~ '^Q[0-9]+$' AND is_current`,
      ),
    );
  });

  test.beforeEach(async ({ browser, context }) => {
    await context.addCookies(await loginAdminCookies(browser));
  });

  for (const vp of [
    { width: 360, height: 740, code: 'EQM' },
    { width: 1280, height: 800, code: 'EQD' },
  ]) {
    test(`tambah, edit, urutkan, hapus @ ${vp.width}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/admin/soal');
      await expect(page.getByRole('heading', { name: 'Manajemen Soal' })).toBeVisible();
      await expect(page.getByText('Q01', { exact: true })).toBeVisible();

      await page.getByRole('button', { name: 'Tambah soal' }).click();
      await page.getByLabel('Kode soal').fill(vp.code);
      await page.getByLabel('Teks soal').fill('Soal uji end-to-end');
      await page.getByRole('button', { name: 'Simpan' }).click();
      await expect(page.getByText('Soal berhasil disimpan.')).toBeVisible();
      await expect(page.getByText(vp.code, { exact: true })).toBeVisible();

      await page.getByRole('button', { name: `Edit ${vp.code}` }).click();
      await page.getByLabel('Teks soal').fill('Soal uji end-to-end diubah');
      await page.getByRole('checkbox', { name: 'Attention check' }).check();
      await page.getByLabel('Nilai diharapkan (attention check)').fill('5');
      await page.getByRole('button', { name: 'Simpan' }).click();
      await expect(page.getByText('Soal uji end-to-end diubah')).toBeVisible();
      await expect(page.getByText('Attention (5)')).toBeVisible();

      // Naikkan satu posisi: tersimpan di server.
      await page.getByRole('button', { name: `Naikkan ${vp.code}` }).click();
      await page.reload();
      const items = page.locator('li', { hasText: vp.code });
      await expect(items.getByText(/#\d+/)).toHaveText('#10');
      await assertNoHorizontalScroll(page, vp.width);

      await page.getByRole('button', { name: `Hapus ${vp.code}` }).click();
      await expect(page.getByRole('alertdialog')).toContainText(`Hapus soal ${vp.code}?`);
      await page.getByRole('button', { name: 'Hapus', exact: true }).click();
      await expect(page.getByText(`Soal ${vp.code} dinonaktifkan.`)).toBeVisible();
      await expect(page.getByText(vp.code, { exact: true })).toHaveCount(0);
    });
  }
});
