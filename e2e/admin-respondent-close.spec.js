import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { expectNoContrastViolations, VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import { respondentRow } from './helpers/respondent-list.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  registerViaApi,
} from './helpers/respondent.js';

const NAMA = 'Belum Tuntas Uji';
let person = null;

test.describe('Admin: anggap responden selesai', () => {
  test.beforeEach(async ({ browser, page }) => {
    await withTestDb((db) =>
      db.query('UPDATE settings SET survey_open = true, auto_close_days = 2 WHERE id = 1'),
    );
    person = await registerViaApi(browser, { nama: NAMA });
    await page.context().addCookies(await loginAdminCookies(browser));
  });

  test.afterEach(async () => {
    if (person) await deleteRespondent(person.id);
    await withTestDb((db) => db.query('UPDATE settings SET auto_close_days = 2 WHERE id = 1'));
  });

  for (const vp of VIEWPORTS) {
    test(`sampai mana, Selesaikan semua, kotak kuning hilang @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await page.goto('/admin/soal');
      const warning = page.getByText(/orang masih mengisi survei/);
      await expect(warning).toContainText('Mereka akan tetap mengisi soal versi lama');
      await assertNoHorizontalScroll(page, vp.width);

      await page.goto('/admin/responden');
      const row = respondentRow(page, NAMA);
      await expect(row).toContainText('Mengisi survei');
      await expect(row).toContainText('Belum menjawab');
      await assertNoHorizontalScroll(page, vp.width);

      await page.getByRole('button', { name: /^Selesaikan semua \(\d+\)$/ }).click();
      const dialog = page.getByRole('alertdialog');
      await expect(dialog).toContainText('Kotak kuning di halaman Soal akan hilang');
      await expect(dialog).toContainText('Data & Ekspor');
      await expectNoContrastViolations(page);

      await dialog.getByRole('button', { name: 'Batal' }).click();
      await expect(dialog).toBeHidden();
      await page.getByRole('button', { name: /^Selesaikan semua \(\d+\)$/ }).click();
      await dialog.getByRole('button', { name: /^Selesaikan \d+ responden$/ }).click();
      await expect(dialog).toBeHidden();
      await expect(
        page.getByRole('button', { name: 'Tidak ada yang perlu diselesaikan' }),
      ).toBeDisabled();

      // Status dan keterangan tidak berubah: tetap terbaca dan tetap masuk filter.
      await expect(row).toContainText('Mengisi survei');
      await expect(row).toContainText('Belum menjawab');

      const loaded = page.waitForResponse((r) => r.url().endsWith('/api/admin/questions'));
      await page.goto('/admin/soal');
      expect((await (await loaded).json()).activeRespondentCount).toBe(0);
      await expect(warning).toHaveCount(0);
    });

    test(`isian hari di Pengaturan tersimpan @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/admin/pengaturan');
      const input = page.getByLabel('Anggap selesai setelah tidak aktif (hari)');
      await expect(input).toHaveValue('2');
      await expect(page.getByText('Isi 0 kalau tidak mau otomatis.')).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);

      await input.fill('7');
      await page.getByRole('button', { name: 'Simpan', exact: true }).click();
      await expect(page.getByText('Pengaturan berhasil disimpan')).toBeVisible();
      await page.reload();
      await expect(input).toHaveValue('7');
    });
  }
});
