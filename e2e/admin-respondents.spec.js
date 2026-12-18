import { expect, test } from '@playwright/test';
import ExcelJS from 'exceljs';

import { loginAdminCookies, adminCredentials } from './helpers/admin-session.js';
import { expectNoContrastViolations, VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import { respondentRow } from './helpers/respondent-list.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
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

async function downloadAllExports(page) {
  const [xlsx] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('data-export-xlsx').click(),
  ]);
  expect(xlsx.suggestedFilename()).toMatch(
    /^Data Survei Lengkap - Perempuan, Pendapatan di bawah 1 jt \(.*\)\.xlsx$/,
  );
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(await xlsx.path());
  expect(workbook.worksheets.map((s) => s.name)).toEqual(SHEETS);
  const names = [];
  workbook.getWorksheet('Data_Responden').eachRow((row, i) => {
    if (i > 1) names.push(String(row.getCell(2).value));
  });
  expect(names).toContain('Ayu Adminuji');
  expect(names).not.toContain('Bima Adminuji');
  expect(workbook.getWorksheet('Data_Responden').getCell('A1').fill.fgColor.argb).toBe('FF2F46C0');

  const [summary] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('data-export-summary').click(),
  ]);
  expect(summary.suggestedFilename()).toMatch(/^Rangkuman Survei - Perempuan, .*\.xlsx$/);
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(await summary.path());
  expect(book.worksheets.map((s) => s.name)).toEqual([
    'Ringkasan',
    'Daftar_Responden',
    'Tipe_Pembeli',
    'Catatan',
  ]);

  await page.getByLabel('Sheet CSV').selectOption('Kamus_Soal');
  const [csv] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('data-export-csv').click(),
  ]);
  expect(csv.suggestedFilename()).toMatch(/^Kamus_Soal - Perempuan, .*\.csv$/);

  // Panduan: pilihan di daftar yang sama, tombol berubah dan hasilnya Excel.
  await page.getByLabel('Sheet CSV').selectOption('Panduan_Kecenderungan');
  await expect(page.getByTestId('data-export-csv')).toHaveCount(0);
  await expect(page.getByTestId('data-export-guide')).toHaveText('Unduh Excel');
  // Tidak diklik: batas 5 ekspor/menit sudah terpakai; isi unduhan diuji di integrasi.
  await expect(page.getByTestId('data-export-guide')).toHaveAttribute(
    'href',
    '/api/admin/export/guide',
  );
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

      await expect(page.getByRole('button', { name: 'Terapkan filter' })).toHaveCount(0);
      if (vp.width >= 1280) {
        const until = await page.getByLabel('Sampai').boundingBox();
        const reset = await page.getByRole('button', { name: 'Reset' }).boundingBox();
        expect(reset.x).toBeGreaterThan(until.x + until.width);
        expect(Math.abs(reset.y + reset.height - (until.y + until.height))).toBeLessThan(2);
      }

      await page.getByLabel('Cari nama').fill('Adminuji');
      await expect(respondentRow(page, 'Ayu Adminuji')).toBeVisible();
      await expect(respondentRow(page, 'Bima Adminuji')).toBeVisible();

      await page.getByLabel('Status').selectOption('SHOPPING');
      await expect(respondentRow(page, 'Ayu Adminuji')).toHaveCount(0);
      await expect(page.getByText('1 dari 1 responden')).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);

      const row = respondentRow(page, 'Bima Adminuji');
      // Kolom No hanya ada di tabel desktop; kartu HP tidak bernomor.
      if (vp.width >= 1024) await expect(row.getByRole('cell').nth(1)).toHaveText('1');
      await row.getByRole('checkbox').check();
      await expect(page).toHaveURL(/\/admin\/responden$/);
      // Klik sel biasa (bukan link nama): seluruh baris membuka detail.
      await row.getByText('Belanja', { exact: true }).click();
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

  test('ekspor rangkuman: detail responden dan panel kecenderungan', async ({ browser, page }) => {
    await adminPage(browser, page, VIEWPORTS[0]);
    await page.goto('/admin/responden');
    await page.getByLabel('Cari nama').fill('Bima Adminuji');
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
    const [filtered] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('profile-export').click(),
    ]);
    expect(filtered.suggestedFilename()).toMatch(/^Rangkuman Dashboard \(.*\)\.xlsx$/);
  });

  for (const vp of VIEWPORTS) {
    test(`detail: jawaban dan katalog bisa dibuka-tutup @ ${vp.name}`, async ({
      browser,
      page,
    }) => {
      const person = await registerViaApi(browser, { nama: 'Cici Bukauji' });
      created.push(person.id);
      await withTestDb((db) =>
        db.query(
          `INSERT INTO answers (respondent_id, question_id, value, question_text_snap)
           SELECT $1, id, 1, text FROM questions WHERE is_current`,
          [person.id],
        ),
      );
      await setRespondentStatus(person.id, 'SHOPPING');
      const shop = await browser.newContext({ baseURL: E2E_BASE_URL });
      await shop.addCookies(person.cookies);
      expect((await shop.request.get('/api/shop/catalog')).ok()).toBeTruthy();
      await shop.close();

      await adminPage(browser, page, vp);
      // Tanpa animasi muncul, supaya kontras tidak dicek saat kartu masih pudar.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/admin/responden/${person.id}`);
      for (const [title, region] of [
        [/^Jawaban survei/, 'Tabel jawaban survei'],
        [/^Katalog ditampilkan/, 'Tabel katalog yang ditampilkan'],
      ]) {
        const toggle = page.getByRole('button', { name: title });
        const box = page.getByRole('region', { name: region });
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(box).toBeHidden();
        await toggle.press('Enter');
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(box).toBeVisible();
        // Layar lebar: tabel digulir di dalam kotak. HP: tampil penuh, tanpa gulir bersarang.
        const scrolls = await box.evaluate((el) => el.scrollHeight > el.clientHeight + 1);
        expect(scrolls).toBe(vp.width >= 768);
        await assertNoHorizontalScroll(page, vp.width);
      }
      await expectNoContrastViolations(page);

      const toggle = page.getByRole('button', { name: /^Jawaban survei/ });
      await toggle.click();
      await expect(page.getByRole('region', { name: 'Tabel jawaban survei' })).toBeHidden();
    });
  }

  test('filter tanpa hasil dan detail tidak ditemukan', async ({ browser, page }) => {
    await adminPage(browser, page, VIEWPORTS[0]);
    await page.goto('/admin/responden');
    await page.getByLabel('Cari nama').fill('tidak-ada-nama-ini-xyz');
    await expect(page.getByText('Tidak ada responden yang cocok dengan filter ini.')).toBeVisible();

    await page.goto('/admin/responden/bukan-uuid');
    await expect(page.getByRole('alert')).toContainText('Responden tidak ditemukan.');
  });

  for (const vp of VIEWPORTS) {
    test(`Data & Ekspor: filter → daftar → unduh sesuai filter @ ${vp.name}`, async ({
      browser,
      page,
    }) => {
      await adminPage(browser, page, vp);
      await page.goto('/admin/ekspor');
      await expect(page.getByRole('heading', { name: 'Data & Ekspor' })).toBeVisible();
      // Awal kecil: hanya filter utama; sisanya muncul setelah "Filter" diklik.
      const toggle = page.getByRole('button', { name: /^Filter/ });
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      // Admin desktop dipadatkan ke 75%, jadi target sentuh 44 px hanya dicek di HP.
      if (vp.width < 768) expect((await toggle.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await expect(page.getByLabel('Usia')).toBeHidden();
      await expect(page.getByLabel('Buang data bermasalah')).toBeHidden();
      await page.getByLabel('Jenis kelamin').selectOption('PEREMPUAN');
      await page.getByLabel('Pendapatan').selectOption('LT_1JT');
      const table = page.getByRole('region', { name: 'Tabel responden yang cocok' });
      await expect(table.getByRole('link', { name: 'Ayu Adminuji' })).toBeVisible();
      await expect(table.getByRole('link', { name: 'Bima Adminuji' })).toHaveCount(0);
      await expect(page.getByText(/\d+ responden cocok/)).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);

      // Batas ekspor 5/menit dipakai bersama semua tombol: unduhan cukup di satu viewport.
      if (vp.width === VIEWPORTS[0].width) {
        await downloadAllExports(page);
      } else {
        await expect(page.getByTestId('data-export-xlsx')).toHaveAttribute(
          'href',
          '/api/admin/export?gender=PEREMPUAN&pendapatan=LT_1JT',
        );
      }

      // Tidak ada yang cocok: pesan kosong, tombol ekspor nonaktif; reset memulihkan daftar.
      await toggle.press('Enter');
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);
      await page.getByLabel('Usia').selectOption('GTE_40');
      // Dikecilkan lagi: isian tersembunyi tetap berlaku dan tetap terhitung.
      await toggle.click();
      await expect(page.getByLabel('Usia')).toBeHidden();
      await expect(toggle).toContainText('(3 aktif)');
      await expect(page.getByText('Tidak ada responden yang cocok.')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Ekspor Excel 8 sheet' })).toBeDisabled();
      await expect(page.getByTestId('data-export-xlsx')).toHaveCount(0);
      await page.getByRole('button', { name: 'Reset filter' }).click();
      await expect(table.getByRole('link', { name: 'Bima Adminuji' })).toBeVisible();

      await table
        .getByRole('row', { name: /Ayu Adminuji/ })
        .getByRole('cell')
        .first()
        .click();
      await expect(page).toHaveURL(/\/admin\/responden\/[0-9a-f-]{36}$/);
    });
  }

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
