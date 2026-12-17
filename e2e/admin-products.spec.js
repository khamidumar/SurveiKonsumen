import { expect, test } from '@playwright/test';
import ExcelJS from 'exceljs';

import { PRODUCT_IMPORT_HEADERS } from '../shared/src/validators/product-import.js';
import { QUESTION_IMPORT_HEADERS } from '../shared/src/validators/question-import.js';
import { loginAdminCookies } from './helpers/admin-session.js';
import { goToLastQuestionPage } from './helpers/admin-questions.js';
import { withTestDb } from './helpers/db.js';
import { assertNoHorizontalScroll } from './helpers/respondent.js';

// PNG 1x1 valid (magic bytes + bisa diproses sharp di server).
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const VIEWPORTS = [
  { width: 360, height: 740, tag: 'M' },
  { width: 1280, height: 800, tag: 'D' },
];

async function xlsx(headers, rows) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Data');
  ws.columns = headers.map((h) => ({ header: h, key: h }));
  for (const r of rows) ws.addRow(r);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

function productRows(prefix) {
  const rows = Array.from({ length: 30 }, (_, i) => ({
    kode_produk: `${prefix}${String(i + 1).padStart(3, '0')}`,
    grup: 'G1',
    nama: `Produk Uji ${i + 1}`,
    kategori: 'Fashion',
    harga_normal: 100000,
    rating: 4.5,
    jumlah_terjual: 10,
    tipe_kriteria: 'HARGA_NORMAL',
    aktif: 'ya',
  }));
  rows[4].harga_diskon = 200000;
  rows[11].tipe_kriteria = 'ALIEN';
  rows[24].rating = 9;
  return rows;
}

async function cleanup() {
  await withTestDb(async (db) => {
    await db.query("DELETE FROM products WHERE kode LIKE 'E2E%'");
    await db.query("DELETE FROM questions WHERE code LIKE 'EQI%'");
  });
}

async function countProducts(prefix) {
  return withTestDb(async (db) => {
    const { rows } = await db.query(
      "SELECT count(*)::int AS n FROM products WHERE kode LIKE $1 || '%'",
      [prefix],
    );
    return rows[0].n;
  });
}

test.describe('Admin: produk & impor', () => {
  test.beforeAll(cleanup);
  test.afterAll(cleanup);
  test.beforeEach(async ({ browser, context }) => {
    await context.addCookies(await loginAdminCookies(browser));
  });

  for (const vp of VIEWPORTS) {
    test(`form produk memfokuskan kolom pertama setelah terbuka @ ${vp.width}`, async ({
      page,
    }) => {
      await page.setViewportSize(vp);
      await page.goto('/admin/produk');
      await page.getByRole('button', { name: 'Tambah produk' }).click();
      await expect(page.getByLabel('Kode produk')).toBeFocused();
    });

    test(`form produk tidak merebut fokus dari kolom yang sedang diisi @ ${vp.width}`, async ({
      page,
    }) => {
      await page.setViewportSize(vp);
      await page.goto('/admin/produk');
      await page.getByRole('button', { name: 'Tambah produk' }).click();
      const harga = page.getByLabel('Harga normal (Rp)');
      await harga.focus();
      // Gaya inline transisi dihapus tepat sebelum event `opened`: itu tanda animasi selesai.
      const panel = page.locator(
        'div:has(> div.pt-6 > div > h2:text-is("Tambah produk"))',
      );
      await expect(panel).not.toHaveAttribute('style', /height/);
      await expect(harga).toBeFocused();
    });

    test(`CRUD produk @ ${vp.width}`, async ({ page }) => {
      const kode = `E2EP${vp.tag}`;
      await page.setViewportSize(vp);
      await page.goto('/admin/produk');
      await expect(page.getByRole('heading', { name: 'Manajemen Produk' })).toBeVisible();
      await expect(page.getByText('Aktif, tampil di katalog semua responden')).toBeVisible();

      await page.getByRole('button', { name: 'Tambah produk' }).click();
      await page.getByLabel('Kode produk').fill(kode);
      await page.getByLabel('Grup produk').fill('Grup Uji');
      await page.getByLabel('Nama produk').fill('Kaos Uji');
      await page.getByLabel('Kategori', { exact: true }).last().fill('Fashion');
      await page.getByLabel('Harga normal (Rp)').fill('150000');
      await page.getByLabel('Harga diskon (opsional)').fill('120000');
      await page.getByRole('button', { name: 'Simpan', exact: true }).click();
      await expect(page.getByText('Produk berhasil disimpan.')).toBeVisible();

      // Kartu "Per kriteria" memakai nama biasa, bukan kode database.
      const perKriteria = page.getByRole('list', { name: 'Jumlah produk per kriteria' });
      await expect(perKriteria.getByRole('listitem').first()).toBeVisible();
      await expect(perKriteria).toContainText(/Harga|Diskon|Rating|Terlaris|Premium|Lainnya/);
      await expect(perKriteria).not.toContainText(/[A-Z]{3,}/);
      await assertNoHorizontalScroll(page, vp.width);

      await expect(page.getByRole('button', { name: 'Terapkan filter' })).toHaveCount(0);
      if (vp.width >= 1280) {
        const aktif = await page.getByRole('search').getByLabel('Aktif').boundingBox();
        const reset = await page.getByRole('button', { name: 'Reset' }).boundingBox();
        expect(reset.x).toBeGreaterThan(aktif.x + aktif.width);
        expect(Math.abs(reset.y + reset.height - (aktif.y + aktif.height))).toBeLessThan(2);
      }
      // Filter diterapkan sendiri: tunggu respons yang sudah terfilter.
      const filtered = page.waitForResponse((r) => new URL(r.url()).searchParams.get('q') === kode);
      await page.getByLabel('Cari').fill(kode);
      await filtered;
      // Tunggu hasil filter: hanya baris produk ini (produk seed lain bisa berharga sama).
      // Di bawah 1024 px produk tampil sebagai kartu, di atasnya sebagai tabel ringkas.
      const row = page.getByRole(vp.width < 1024 ? 'listitem' : 'row').filter({ hasText: kode });
      await expect(row).toHaveCount(1);
      await expect(row.getByText('-20%')).toBeVisible();
      await expect(row.getByText('Rp 120.000')).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      // Tabel/daftar produk sendiri juga tidak boleh perlu digeser ke samping.
      const list = page.getByRole(vp.width < 1024 ? 'list' : 'table', {
        name: vp.width < 1024 ? 'Daftar produk' : 'Tabel produk',
      });
      const overflow = await list.evaluate(
        (el) => el.parentElement.scrollWidth - el.parentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      await page.getByRole('button', { name: `Edit ${kode}` }).click();
      await page.getByLabel('Upload foto produk (jpg/png/webp, maks 2 MB)').setInputFiles({
        name: 'foto.png',
        mimeType: 'image/png',
        buffer: PNG,
      });
      await expect(page.getByText('Foto produk berhasil diunggah.')).toBeVisible();
      await page.getByLabel('Nama produk').fill('Kaos Uji Diubah');
      // Ongkir: matikan "Gratis ongkir", nominal wajib diisi > 0.
      const gratis = page.getByRole('switch', { name: 'Gratis ongkir' });
      await expect(gratis).toBeChecked();
      await gratis.click();
      await page.getByRole('button', { name: 'Simpan', exact: true }).click();
      await expect(
        page.getByText('Isi ongkir lebih dari Rp 0, atau aktifkan Gratis ongkir.'),
      ).toBeVisible();
      await page.getByLabel('Ongkir (Rp)').fill('12000');
      await page.getByRole('button', { name: 'Simpan', exact: true }).click();
      await expect(row.getByText('Kaos Uji Diubah')).toBeVisible();
      await expect(row.getByText('Ongkir Rp 12.000')).toBeVisible();
      const saved = await withTestDb(async (db) => {
        const { rows } = await db.query('SELECT foto_url, ongkir FROM products WHERE kode = $1', [
          kode,
        ]);
        return rows[0];
      });
      expect(saved.foto_url).toMatch(/^\/uploads\/[a-f0-9]+\.webp$/);
      expect(saved.ongkir).toBe(12000);

      await page.getByRole('button', { name: `Hapus ${kode}` }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: 'Hapus' }).click();
      await expect(page.getByText(`Produk ${kode} dinonaktifkan.`)).toBeVisible();
      await expect(page.getByText('Tidak ada produk yang cocok dengan filter ini.')).toBeVisible();
    });

    test(`impor produk dengan baris error @ ${vp.width}`, async ({ page }) => {
      const prefix = `E2EIMP${vp.tag}`;
      await page.setViewportSize(vp);
      await page.goto('/admin/produk/impor');
      await expect(page.getByRole('heading', { name: /Impor Massal Produk/ })).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);

      await page.locator('input[type="file"]').setInputFiles({
        name: 'produk.xlsx',
        mimeType: XLSX_MIME,
        buffer: await xlsx(PRODUCT_IMPORT_HEADERS, productRows(prefix)),
      });
      await page.getByRole('button', { name: /Unggah & Pratinjau/ }).click();
      await expect(page.getByText('Ringkasan Pratinjau')).toBeVisible();
      await expect(page.getByText('30', { exact: true }).first()).toBeVisible();
      await expect(page.getByText(/Error per Baris \(3\)/)).toBeVisible();
      for (const n of [6, 13, 26]) {
        await expect(page.getByText(new RegExp(`Baris ${n}\\b`))).toBeVisible();
      }
      await assertNoHorizontalScroll(page, vp.width);
      expect(await countProducts(prefix)).toBe(0);

      await expect(page.getByRole('button', { name: /Simpan \(Batalkan/ })).toBeDisabled();
      await page.getByRole('button', { name: 'Simpan Semua Baris Valid' }).click();
      await expect(page.getByText('Impor berhasil! Ditambahkan: 27, Diperbarui: 0.')).toBeVisible();
      expect(await countProducts(prefix)).toBe(27);
    });

    test(`impor soal @ ${vp.width}`, async ({ page }) => {
      const code = `EQI${vp.tag}`;
      await page.setViewportSize(vp);
      await page.goto('/admin/soal/impor');
      await expect(page.getByRole('heading', { name: 'Impor Soal (Excel/CSV)' })).toBeVisible();
      await page.locator('input[type="file"]').setInputFiles({
        name: 'soal.xlsx',
        mimeType: XLSX_MIME,
        buffer: await xlsx(QUESTION_IMPORT_HEADERS, [
          { kode_soal: code, teks_soal: `Soal impor uji ${vp.width}`, aktif: 'ya' },
          { kode_soal: '', teks_soal: '', aktif: 'ya' },
          { kode_soal: `${code}X`, teks_soal: 'Baris tidak valid', aktif: 'mungkin' },
        ]),
      });
      await page.getByRole('button', { name: /Unggah & Pratinjau/ }).click();
      await expect(page.getByText(/Error per Baris \(2\)/)).toBeVisible();
      await expect(
        page.getByText('Tidak ada soal attention check aktif dalam file impor.'),
      ).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);

      await page.getByRole('button', { name: 'Simpan Semua Baris Valid' }).click();
      await expect(page.getByText(/Impor soal berhasil! Baru: 1/)).toBeVisible();
      await page.goto('/admin/soal');
      await goToLastQuestionPage(page);
      await expect(page.getByText(`Soal impor uji ${vp.width}`)).toBeVisible();
    });

    test(`foto massal @ ${vp.width}`, async ({ page }) => {
      const kode = `E2EFOTO${vp.tag}`;
      await withTestDb((db) =>
        db.query(
          `INSERT INTO products (kode, grup, nama, kategori, harga_normal, rating,
             jumlah_terjual, kriteria)
           VALUES ($1, 'G', 'Produk Foto Uji', 'K', 1000, 4.5, 0, 'HARGA_NORMAL')`,
          [kode],
        ),
      );
      const png = PNG;

      await page.setViewportSize(vp);
      await page.goto('/admin/produk/foto-massal');
      await expect(page.getByRole('heading', { name: 'Unggah Foto Produk Massal' })).toBeVisible();
      await page.locator('input[type="file"]').setInputFiles([
        { name: `${kode}.png`, mimeType: 'image/png', buffer: png },
        { name: 'TIDAKADA.png', mimeType: 'image/png', buffer: png },
        { name: 'rusak.png', mimeType: 'image/png', buffer: Buffer.from('bukan gambar') },
      ]);
      await page.getByRole('button', { name: /Unggah & Pratinjau/ }).click();
      await expect(page.getByText('Cocok (1)')).toBeVisible();
      await expect(page.getByText('Kode produk tidak ditemukan (1)')).toBeVisible();
      await expect(page.getByText('Gagal validasi (1)')).toBeVisible();
      await expect(page.getByRole('img', { name: kode })).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);

      await page.getByRole('button', { name: 'Konfirmasi & Simpan Foto' }).click();
      await expect(page.getByText(/Berhasil\. Disimpan: 1/)).toBeVisible();
    });
  }
});
