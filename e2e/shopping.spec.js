import { expect, test } from '@playwright/test';

import { expectNoContrastViolations, VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  registerViaApi,
  setRespondentStatus,
} from './helpers/respondent.js';

const INSUFFICIENT = 'Maaf, sisa uang dummy Anda tidak mencukupi.';
const created = [];

async function respondentIdByName(nama) {
  return withTestDb(async (db) => {
    const { rows } = await db.query('SELECT id FROM respondents WHERE nama = $1', [nama]);
    return rows[0]?.id;
  });
}

const rupiah = (text) => Number(text.replace(/[^\d]/g, ''));

/** Keranjang menurut server (sumber kebenaran), setelah jumlah barang mencapai `jumlahItem`. */
async function serverCart(page, jumlahItem) {
  let cart;
  await expect
    .poll(async () => {
      const res = await page.request.get('/api/shop/cart');
      cart = await res.json();
      return cart.jumlahItem;
    })
    .toBe(jumlahItem);
  return cart;
}

/** Angka dompet beranimasi ≤ 300 ms; tunggu sampai nilai akhirnya sama dengan server. */
async function expectWallet(page, cart) {
  await expect
    .poll(async () => rupiah(await page.getByTestId('total-belanja').textContent()))
    .toBe(cart.totalBelanja);
  await expect
    .poll(async () => rupiah(await page.getByTestId('sisa-saldo').textContent()))
    .toBe(cart.sisaSaldo);
}

async function registerThroughUi(page, nama, genderLabel) {
  await page.goto('/mulai');
  await page.getByLabel('Nama lengkap').fill(nama);
  await page.getByLabel(genderLabel).check();
  await page.getByLabel('Tanggal lahir').fill('1997-03-15');
  await page.getByRole('button', { name: /Lanjut ke survei/ }).click();
  await expect(page.getByText('Pendaftaran berhasil')).toBeVisible();
  await page.getByRole('button', { name: 'Lanjut ke survei' }).click();
  await expect(page).toHaveURL(/\/survei$/);
}

async function answerAllQuestions(page) {
  await expect(page.getByRole('radio').first()).toBeVisible({ timeout: 15_000 });
  const radios = page.getByRole('radio', { name: /^4\s*-/ });
  const count = await radios.count();
  for (let i = 0; i < count; i += 1) await radios.nth(i).click();
  await expect(page.getByText('Semua soal sudah terjawab.')).toBeVisible();
  await expect(page.getByText('Menyimpan...')).toHaveCount(0, { timeout: 10_000 });
  await page.getByRole('button', { name: 'Lanjut ke simulasi belanja' }).click();
  await page.waitForURL('**/belanja', { timeout: 15_000 });
}

test.describe('Simulasi belanja E2E', () => {
  test.beforeAll(async () => {
    await withTestDb((db) =>
      db.query(
        `UPDATE settings SET survey_open = true, saldo_awal = 2000000, max_qty_per_product = 5
          WHERE id = 1`,
      ),
    );
  });

  test.afterAll(async () => {
    for (const id of created) await deleteRespondent(id);
  });

  const journeys = [
    { vp: VIEWPORTS[0], gender: 'Laki-laki', nama: 'Uji Belanja Pria Ponsel' },
    { vp: VIEWPORTS[1], gender: 'Perempuan', nama: 'Uji Belanja Wanita Desktop' },
  ];

  for (const { vp, gender, nama } of journeys) {
    test(`jalur penuh ${gender} @ ${vp.name}: daftar → survei → belanja → struk`, async ({
      page,
    }) => {
      page.on('dialog', (dialog) => dialog.accept());
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await registerThroughUi(page, nama, gender);
      created.push(await respondentIdByName(nama));
      await answerAllQuestions(page);

      await expect(page.getByRole('heading', { name: 'Simulasi Belanja' })).toBeVisible();
      await expect(page.getByText('Langkah 3 dari 3')).toBeVisible();
      const cards = page.locator('article[data-product-kode]');
      await expect(cards.first()).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);

      const sisa = page.getByTestId('sisa-saldo');
      const saldoAwal = rupiah(await sisa.textContent());
      expect(saldoAwal).toBe(2_000_000);

      // Tambah produk pertama dari kartu.
      const firstKode = await cards.first().getAttribute('data-product-kode');
      await cards
        .first()
        .getByRole('button', { name: /^\+ Keranjang/ })
        .click();
      await expect(cards.first().getByRole('button', { name: /\+ Keranjang \(1\)/ })).toBeVisible();
      const afterOne = await serverCart(page, 1);
      await expectWallet(page, afterOne);

      // Refresh: keranjang tetap (server sumber kebenaran).
      await page.reload();
      await expect(cards.first()).toBeVisible();
      await expect(page.getByRole('button', { name: /^Keranjang, 1 barang/ })).toBeVisible();

      // Quick view produk kedua: tambah 2 lewat stepper.
      const second = cards.nth(1);
      const secondName = (await second.locator('button').nth(1).textContent()).trim();
      await second.locator('button').first().click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: secondName })).toBeVisible();
      await dialog.getByRole('button', { name: `Tambah ${secondName}` }).click();
      await dialog.getByRole('button', { name: `Tambah ${secondName}` }).click();
      await expect(dialog.getByText('2', { exact: true })).toBeVisible();
      await dialog.getByRole('button', { name: 'Tutup' }).click();
      await expect(page.getByRole('button', { name: /^Keranjang, 3 barang/ })).toBeVisible();

      // Filter kategori.
      const chips = page.getByRole('group', { name: 'Filter kategori' }).getByRole('button');
      expect(await chips.count()).toBeGreaterThan(1);
      await chips.nth(1).click();
      await expect(chips.nth(1)).toHaveAttribute('aria-pressed', 'true');
      await chips.first().click();

      // Keranjang: kurangi produk pertama sampai hilang, lalu checkout.
      await page.getByRole('button', { name: /^Keranjang, 3 barang/ }).click();
      const sheet = page.getByRole('dialog', { name: 'Keranjang' });
      await expect(sheet.locator(`[data-cart-kode="${firstKode}"]`)).toBeVisible();
      await sheet
        .locator(`[data-cart-kode="${firstKode}"]`)
        .getByRole('button', { name: /^Hapus/ })
        .click();
      await expect(sheet.locator(`[data-cart-kode="${firstKode}"]`)).toHaveCount(0);
      // Latar di belakang sheet modal tersembunyi dari pembaca layar; periksa isi sheet.
      await expect(sheet.locator('[data-cart-kode]')).toHaveCount(1);
      await assertNoHorizontalScroll(page, vp.width);

      await expect(
        sheet.getByRole('button', { name: 'Beli / Selesaikan Pembelian' }),
      ).toBeEnabled();
      await sheet.getByRole('button', { name: 'Beli / Selesaikan Pembelian' }).click();
      const confirm = page.getByRole('alertdialog');
      await expect(confirm.getByText('Selesaikan pembelian?')).toBeVisible();
      const finalCart = await serverCart(page, 2);
      await expectWallet(page, finalCart);
      const finalTotal = finalCart.totalBelanja;
      await confirm.getByRole('button', { name: 'Ya, selesaikan' }).click();

      await page.waitForURL('**/selesai', { timeout: 15_000 });
      await expect(page.getByRole('heading', { name: 'Terima Kasih!' })).toBeVisible();
      expect(rupiah(await page.getByTestId('receipt-total').textContent())).toBe(finalTotal);
      expect(rupiah(await page.getByTestId('receipt-sisa').textContent())).toBe(
        saldoAwal - finalTotal,
      );
      await expect(page.getByText(secondName)).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);

      // Refresh struk tetap; /belanja dialihkan ke /selesai.
      await page.reload();
      await expect(page.getByRole('heading', { name: 'Terima Kasih!' })).toBeVisible();
      await page.goto('/belanja');
      await expect(page).toHaveURL(/\/selesai$/);
    });
  }

  for (const vp of VIEWPORTS) {
    test(`saldo kurang: toast dan keranjang tidak berubah @ ${vp.name}`, async ({ browser }) => {
      const r = await registerViaApi(browser, {
        nama: `Uji Saldo Kurang ${vp.width === 360 ? 'Ponsel' : 'Desktop'}`,
      });
      created.push(r.id);
      await setRespondentStatus(r.id, 'SHOPPING');
      await withTestDb((db) =>
        db.query('UPDATE respondents SET saldo_awal = 1000 WHERE id = $1', [r.id]),
      );

      const context = await browser.newContext({ baseURL: E2E_BASE_URL });
      await context.addCookies(r.cookies);
      const page = await context.newPage();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/belanja');

      const card = page.locator('article[data-product-kode]').first();
      await card.getByRole('button', { name: /^\+ Keranjang/ }).click();
      await expect(page.getByText(INSUFFICIENT)).toBeVisible();
      await expect(card.getByRole('button', { name: /^\+ Keranjang \(/ })).toHaveCount(0);
      await expect(page.getByTestId('sisa-saldo')).toHaveText('Rp 1.000');
      await expect(page.getByRole('button', { name: /^Keranjang, 0 barang/ })).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await context.close();
    });
  }
});
