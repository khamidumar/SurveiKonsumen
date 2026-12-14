import { expect, test } from '@playwright/test';
import ExcelJS from 'exceljs';

import { loginAdminCookies, adminCredentials } from './helpers/admin-session.js';
import { expectNoContrastViolations, VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  registerViaApi,
  setRespondentStatus,
} from './helpers/respondent.js';

const SHEETS = [
  'Data_Responden',
  'Jawaban_Survei',
  'Transaksi_Belanja',
  'Detail_Item_Belanja',
  'Log_Perilaku',
  'Katalog_Ditampilkan',
  'Kamus_Soal',
  'Kamus_Produk',
];
const created = [];

async function adminPage(browser, page, vp) {
  await page.context().addCookies(await loginAdminCookies(browser));
  await page.setViewportSize({ width: vp.width, height: vp.height });
}

const countRespondents = () =>
  withTestDb(async (db) => {
    const { rows } = await db.query('SELECT count(*)::int AS n FROM respondents');
    return rows[0].n;
  });

test.describe('Admin: data responden, ekspor, zona bahaya', () => {
  test.beforeAll(async ({ browser }) => {
    await withTestDb((db) => db.query('UPDATE settings SET survey_open = true WHERE id = 1'));
    const a = await registerViaApi(browser, {
      nama: 'Ayu Adminuji',
      gender: 'PEREMPUAN',
      pendapatan: 'LT_1JT',
    });
    const b = await registerViaApi(browser, {
      nama: 'Bima Adminuji',
      gender: 'LAKI_LAKI',
      pendapatan: '7_10JT',
      paylater: 'BELUM_TERTARIK',
    });
    created.push(a.id, b.id);
    await setRespondentStatus(b.id, 'SHOPPING');
  });

  test.afterAll(async () => {
    for (const id of created) await deleteRespondent(id);
  });

  for (const vp of VIEWPORTS) {
    test(`daftar → filter → detail @ ${vp.name}`, async ({ browser, page }) => {
      await adminPage(browser, page, vp);
      await page.goto('/admin/responden');
      await expect(page.getByRole('heading', { name: 'Data Responden' })).toBeVisible();

      await page.getByLabel('Cari nama').fill('Adminuji');
      await page.getByRole('button', { name: 'Terapkan filter' }).click();
      await expect(page.getByRole('cell', { name: 'Ayu Adminuji' })).toBeVisible();
      await expect(page.getByRole('cell', { name: 'Bima Adminuji' })).toBeVisible();

      await page.getByLabel('Status').selectOption('SHOPPING');
      await page.getByRole('button', { name: 'Terapkan filter' }).click();
      await expect(page.getByRole('cell', { name: 'Ayu Adminuji' })).toHaveCount(0);
      await expect(page.getByText('Total: 1')).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);

      const row = page.getByRole('row').filter({ hasText: 'Bima Adminuji' });
      await expect(row.getByRole('cell').nth(1)).toHaveText('1');
      await row.getByRole('checkbox').check();
      await expect(page).toHaveURL(/\/admin\/responden$/);
      // Klik sel biasa (bukan link nama): seluruh baris membuka detail.
      await row.getByRole('cell', { name: 'Belanja' }).click();
      await expect(page).toHaveURL(/\/admin\/responden\/[0-9a-f-]{36}$/);
      await expect(page.getByRole('heading', { name: 'Bima Adminuji' })).toBeVisible();
      for (const title of ['Profil', 'Waktu', 'Durasi', 'Transaksi']) {
        await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
      }
      await expect(page.getByText('Rp7 juta - Rp9,9 juta')).toBeVisible();
      await expect(
        page.getByText('Belum pernah, tetapi tertarik untuk menggunakannya.'),
      ).toBeVisible();
      await expect(page.getByText('Belum checkout.')).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);

      await page.getByRole('link', { name: 'Kembali', exact: true }).click();
      await expect(page).toHaveURL(/\/admin\/responden$/);
    });
  }

  test('ekspor rangkuman: detail responden dan dashboard', async ({ browser, page }) => {
    await adminPage(browser, page, VIEWPORTS[0]);
    await page.goto('/admin/responden');
    await page.getByLabel('Cari nama').fill('Bima Adminuji');
    await page.getByRole('button', { name: 'Terapkan filter' }).click();
    await page.getByRole('link', { name: 'Bima Adminuji' }).click();
    const link = page.getByTestId('respondent-export');
    await expect(link).toBeVisible();
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await assertNoHorizontalScroll(page, VIEWPORTS[0].width);
    const [one] = await Promise.all([page.waitForEvent('download'), link.click()]);
    expect(one.suggestedFilename()).toMatch(/^Rangkuman R-\d{5} - Bima Adminuji \(.*\)\.xlsx$/);
    const detail = new ExcelJS.Workbook();
    await detail.xlsx.readFile(await one.path());
    expect(detail.worksheets.map((w) => w.name)).toEqual(['Ringkasan', 'Belanja']);
    let text = '';
    detail.eachSheet((sheet) => sheet.eachRow((row) => (text += `${row.values.join('|')}\n`)));
    expect(text).toContain('Responden ini belum checkout.');
    expect(text).toContain('Nama|Bima Adminuji');

    await page.goto('/admin');
    const [all] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('export-summary').click(),
    ]);
    expect(all.suggestedFilename()).toMatch(/^Rangkuman Dashboard \(.*\)\.xlsx$/);
    const summary = new ExcelJS.Workbook();
    await summary.xlsx.readFile(await all.path());
    expect(summary.worksheets.map((w) => w.name)).toEqual(['Ringkasan', 'Tipe_Pembeli', 'Catatan']);

    const [filtered] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('profile-export').click(),
    ]);
    expect(filtered.suggestedFilename()).toMatch(/^Rangkuman Dashboard \(.*\)\.xlsx$/);
  });

  test('filter tanpa hasil dan detail tidak ditemukan', async ({ browser, page }) => {
    await adminPage(browser, page, VIEWPORTS[0]);
    await page.goto('/admin/responden');
    await page.getByLabel('Cari nama').fill('tidak-ada-nama-ini-xyz');
    await page.getByRole('button', { name: 'Terapkan filter' }).click();
    await expect(page.getByText('Tidak ada responden yang cocok dengan filter ini.')).toBeVisible();

    await page.goto('/admin/responden/bukan-uuid');
    await expect(page.getByRole('alert')).toContainText('Responden tidak ditemukan.');
  });

  test('ekspor Excel dari dashboard berisi 8 sheet', async ({ browser, page }) => {
    await adminPage(browser, page, VIEWPORTS[1]);
    await page.goto('/admin');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Ekspor Excel' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^Data Survei Lengkap \(.*\)\.xlsx$/);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(await download.path());
    expect(workbook.worksheets.map((s) => s.name)).toEqual(SHEETS);
    const names = [];
    workbook.getWorksheet('Data_Responden').eachRow((row, i) => {
      if (i > 1) names.push(String(row.getCell(2).value));
    });
    expect(names).toEqual(expect.arrayContaining(['Ayu Adminuji', 'Bima Adminuji']));

    await page.getByLabel('Sheet CSV').selectOption('Kamus_Soal');
    const [csv] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Ekspor CSV' }).click(),
    ]);
    expect(csv.suggestedFilename()).toMatch(/^Data Survei - Kamus_Soal \(.*\)\.csv$/);
  });

  test('zona bahaya: password salah ditolak, HAPUS + password menghapus', async ({
    browser,
    page,
  }) => {
    await adminPage(browser, page, VIEWPORTS[0]);
    await page.goto('/admin/pengaturan');
    const submit = page.getByRole('button', { name: 'Hapus data uji coba' });
    await expect(submit).toBeDisabled();

    await page.getByLabel(/Ketik HAPUS/).fill('HAPUS');
    await page.getByLabel('Password admin').fill('password-salah-e2e');
    await submit.click();
    await expect(page.getByRole('alert')).toContainText('Password admin salah.');
    expect(await countRespondents()).toBeGreaterThanOrEqual(2);
    await assertNoHorizontalScroll(page, VIEWPORTS[0].width);
    await expectNoContrastViolations(page);

    await page.getByLabel('Password admin').fill(adminCredentials().password);
    await submit.click();
    await expect(page.getByRole('status')).toContainText('Data uji coba dihapus.');
    expect(await countRespondents()).toBe(0);
    created.length = 0;
  });
});
