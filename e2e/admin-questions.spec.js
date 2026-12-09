import { expect, test } from '@playwright/test';

import { INSTRUMENT_QUESTIONS } from '../backend/db/lib/instrument-60.js';
import { loginAdminCookies } from './helpers/admin-session.js';
import { withTestDb } from './helpers/db.js';
import { assertNoHorizontalScroll } from './helpers/respondent.js';

async function cleanup() {
  await withTestDb((db) => db.query(`DELETE FROM questions WHERE code LIKE 'EQ%'`));
}

test.describe('Admin: manajemen soal', () => {
  // Berurutan: tes saling menambah/menghapus soal di DB yang sama, sedangkan tes pagination
  // mengandalkan jumlah soal instrumen (60).
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(cleanup);
  test.afterAll(async () => {
    await cleanup();
    // Kembalikan urutan instrumen seed (V01_1 = 1 … V20_3 = 60).
    await withTestDb(async (db) => {
      for (const q of INSTRUMENT_QUESTIONS) {
        await db.query('UPDATE questions SET sort_order = $2 WHERE code = $1 AND is_current', [
          q.code,
          q.order,
        ]);
      }
    });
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
      await expect(page.getByText('V01_1', { exact: true })).toBeVisible();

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
      // Daftar dibuka di halaman 1; soal di urutan #60 ada di halaman 3 (20 soal per halaman).
      await page.getByRole('button', { name: 'Berikutnya' }).click();
      await page.getByRole('button', { name: 'Berikutnya' }).click();
      const items = page.locator('li', { hasText: vp.code });
      await expect(items.getByText(/#\d+/)).toHaveText('#60');
      await assertNoHorizontalScroll(page, vp.width);

      await page.getByRole('button', { name: `Hapus ${vp.code}` }).click();
      await expect(page.getByRole('alertdialog')).toContainText(`Hapus soal ${vp.code}?`);
      await page.getByRole('button', { name: 'Hapus', exact: true }).click();
      await expect(page.getByText(`Soal ${vp.code} dinonaktifkan.`)).toBeVisible();
      await expect(page.getByText(vp.code, { exact: true })).toHaveCount(0);
    });

    test(`pagination 20 soal per halaman @ ${vp.width}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/admin/soal');
      const rows = page.locator('ul.divide-y > li');
      const prev = page.getByRole('button', { name: 'Sebelumnya' });
      const next = page.getByRole('button', { name: 'Berikutnya' });

      await expect(rows).toHaveCount(20);
      await expect(page.getByText('Menampilkan 1–20 dari 60 soal')).toBeVisible();
      await expect(page.getByText('Hal 1/3')).toBeVisible();
      await expect(prev).toBeDisabled();
      await expect(page.getByText('V01_1', { exact: true })).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);

      await next.click();
      await expect(page.getByText('Menampilkan 21–40 dari 60 soal')).toBeVisible();
      await expect(rows).toHaveCount(20);
      await expect(page.getByText('V01_1', { exact: true })).toHaveCount(0);

      await next.click();
      await expect(page.getByText('Hal 3/3')).toBeVisible();
      await expect(page.getByText('Menampilkan 41–60 dari 60 soal')).toBeVisible();
      await expect(rows).toHaveCount(20);
      await expect(next).toBeDisabled();
      await assertNoHorizontalScroll(page, vp.width);

      await prev.click();
      await expect(page.getByText('Hal 2/3')).toBeVisible();
    });

    test(`soal pilihan ganda dengan opsi lain @ ${vp.width}`, async ({ page }) => {
      const code = `${vp.code}C`;
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/admin/soal');
      await page.getByRole('button', { name: 'Tambah soal' }).click();
      await page.getByLabel('Kode soal').fill(code);
      await page.getByLabel('Jenis soal').selectOption({ label: 'Pilihan ganda' });
      await expect(page.getByRole('checkbox', { name: 'Attention check' })).toHaveCount(0);
      await page.getByLabel('Bagian (opsional)').fill('Bagian Uji');
      await page.getByLabel('Teks soal').fill('Apa yang Anda periksa dulu?');

      // Opsi kosong ditolak di klien sebelum dikirim.
      await page.getByLabel('A', { exact: true }).fill('Harga');
      await page.getByRole('button', { name: 'Simpan' }).click();
      await expect(page.getByText('Isi minimal 2 opsi jawaban.')).toBeVisible();

      await page.getByLabel('B', { exact: true }).fill('Ulasan');
      await page.getByRole('button', { name: 'Tambah opsi C' }).click();
      await page.getByLabel('C', { exact: true }).fill('Lainnya');
      await page.getByLabel('Opsi dengan isian teks').selectOption({ label: 'Opsi C' });
      await assertNoHorizontalScroll(page, vp.width);
      await page.getByRole('button', { name: 'Simpan' }).click();
      await expect(page.getByText('Soal berhasil disimpan.')).toBeVisible();

      const item = page.locator('li', { hasText: code });
      await expect(item.getByText('Pilihan ganda')).toBeVisible();
      await expect(item.getByText('Bagian Uji')).toBeVisible();
      await expect(item.getByText(/C\. Lainnya\s*\(isian lain\)/)).toBeVisible();

      await page.getByRole('button', { name: `Hapus ${code}` }).click();
      await page.getByRole('button', { name: 'Hapus', exact: true }).click();
      await expect(page.getByText(code, { exact: true })).toHaveCount(0);
    });
  }
});
