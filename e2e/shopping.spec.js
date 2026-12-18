import { expect, test } from '@playwright/test';

import { expectNoContrastViolations, VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  fillRegistration,
  registerViaApi,
  setRespondentStatus,
} from './helpers/respondent.js';
import { completeSurveyViaUi } from './helpers/survey.js';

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

async function registerThroughUi(page, nama, profile) {
  await page.goto('/mulai');
  await fillRegistration(page, { nama, ...profile });
  await page.getByRole('button', { name: /Simpan dan lanjut/ }).click();
  await expect(page).toHaveURL(/\/petunjuk$/);
  await expect(page.getByTestId('ticket-transition')).toHaveCount(0);
  await page.getByRole('button', { name: 'Lanjut ke survei' }).click();
  await expect(page).toHaveURL(/\/survei$/);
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
    {
      vp: VIEWPORTS[0],
      nama: 'Uji Belanja Ponsel',
      profile: {
        gender: 'Perempuan',
        pendapatan: '< Rp1 juta',
        paylater: 'Ya, dan masih sering menggunakannya.',
      },
    },
    {
      vp: VIEWPORTS[1],
      nama: 'Uji Belanja Desktop',
      profile: {
        gender: 'Laki-laki',
        pendapatan: '≥ Rp10 juta',
        paylater: 'Belum pernah dan tidak tertarik menggunakannya.',
      },
    },
  ];

  for (const { vp, nama, profile } of journeys) {
    test(`jalur penuh @ ${vp.name}: daftar → survei → belanja → struk`, async ({ page }) => {
      page.on('dialog', (dialog) => dialog.accept());
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await registerThroughUi(page, nama, profile);
      created.push(await respondentIdByName(nama));
      await completeSurveyViaUi(page);

      await expect(page.getByRole('heading', { name: 'Simulasi Belanja' })).toBeVisible();
      await expect(page.locator('[aria-current="step"]')).toContainText('Belanja');
      const cards = page.locator('article[data-product-kode]');
      await expect(cards.first()).toBeVisible();
      // Foto 6 produk pertama dimuat langsung; sisanya menunggu mendekati layar (hemat kuota).
      const loadingModes = await cards.evaluateAll((els) =>
        els.map((el) => el.querySelector('img')?.getAttribute('loading') ?? null),
      );
      loadingModes.forEach((mode, i) => {
        if (mode !== null) expect(mode, `foto kartu ke-${i + 1}`).toBe(i >= 6 ? 'lazy' : 'eager');
      });
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);

      const sisa = page.getByTestId('sisa-saldo');
      const saldoAwal = rupiah(await sisa.textContent());
      expect(saldoAwal).toBe(2_000_000);

      // Tambah produk pertama dari kartu.
      const firstKode = await cards.first().getAttribute('data-product-kode');
      await cards
        .first()
        .getByRole('button', { name: /^Tambah/ })
        .click();
      await expect(cards.first().getByRole('button', { name: /^Tambah lagi \(1\)/ })).toBeVisible();
      const afterOne = await serverCart(page, 1);
      await expectWallet(page, afterOne);

      // Refresh: keranjang tetap (server sumber kebenaran).
      await page.reload();
      await expect(cards.first()).toBeVisible();
      await expect(page.getByRole('button', { name: /^Keranjang 1 barang/ })).toBeVisible();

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
      await expect(page.getByRole('button', { name: /^Keranjang 3 barang/ })).toBeVisible();

      // Filter kategori.
      const chips = page.getByRole('group', { name: 'Filter kategori' }).getByRole('button');
      expect(await chips.count()).toBeGreaterThan(1);
      await chips.nth(1).click();
      await expect(chips.nth(1)).toHaveAttribute('aria-pressed', 'true');
      await chips.first().click();

      // Keranjang: kurangi produk pertama sampai hilang, lalu checkout.
      await page.getByRole('button', { name: /^Keranjang 3 barang/ }).click();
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

      await expect(sheet.getByRole('button', { name: 'Selesaikan pembelian' })).toBeEnabled();
      await sheet.getByRole('button', { name: 'Selesaikan pembelian' }).click();
      const confirm = page.getByRole('alertdialog');
      await expect(confirm.getByText('Selesaikan pembelian?')).toBeVisible();
      const finalCart = await serverCart(page, 2);
      await expectWallet(page, finalCart);
      const finalTotal = finalCart.totalBelanja;
      await confirm.getByRole('button', { name: 'Ya, selesaikan' }).click();

      await page.waitForURL('**/selesai', { timeout: 15_000 });
      await expect(page.getByRole('heading', { name: /^Terima kasih/, level: 1 })).toBeVisible();
      expect(rupiah(await page.getByTestId('receipt-total').textContent())).toBe(finalTotal);
      expect(rupiah(await page.getByTestId('receipt-sisa').textContent())).toBe(
        saldoAwal - finalTotal,
      );
      await expect(page.getByText(secondName)).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);

      // Refresh struk tetap; /belanja dialihkan ke /selesai.
      await page.reload();
      await expect(page.getByRole('heading', { name: /^Terima kasih/, level: 1 })).toBeVisible();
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
      await card.getByRole('button', { name: /^Tambah/ }).click();
      await expect(page.getByText(INSUFFICIENT)).toBeVisible();
      await expect(card.getByRole('button', { name: /^Tambah lagi \(/ })).toHaveCount(0);
      await expect(page.getByTestId('sisa-saldo')).toHaveText('Rp 1.000');
      await expect(page.getByRole('button', { name: /^Keranjang 0 barang/ })).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await context.close();
    });
  }

  test.describe('ongkir per produk', () => {
    const KODE = 'P1A';
    test.beforeAll(() =>
      withTestDb((db) => db.query('UPDATE products SET ongkir = 15000 WHERE kode = $1', [KODE])),
    );
    test.afterAll(() =>
      withTestDb((db) => db.query('UPDATE products SET ongkir = 0 WHERE kode = $1', [KODE])),
    );

    for (const vp of VIEWPORTS) {
      test(`kartu, keranjang, dan struk menampilkan ongkir @ ${vp.name}`, async ({ browser }) => {
        const r = await registerViaApi(browser, {
          nama: `Uji Ongkir ${vp.width === 360 ? 'Ponsel' : 'Desktop'}`,
        });
        created.push(r.id);
        await setRespondentStatus(r.id, 'SHOPPING');

        const context = await browser.newContext({ baseURL: E2E_BASE_URL });
        await context.addCookies(r.cookies);
        const page = await context.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/belanja');

        const card = page.locator(`article[data-product-kode="${KODE}"]`);
        await expect(card.getByText('Ongkir Rp 15.000')).toBeVisible();
        const free = page
          .locator('article[data-product-kode]')
          .filter({ hasText: 'Gratis ongkir' });
        expect(await free.count()).toBeGreaterThan(0);

        await card.getByRole('button', { name: /^Tambah/ }).click();
        const cart = await serverCart(page, 1);
        expect(cart.totalOngkir).toBe(15000);
        expect(cart.totalBelanja).toBe(cart.totalBarang + 15000);
        await expectWallet(page, cart);

        await page.getByRole('button', { name: /^Keranjang 1 barang/ }).click();
        const sheet = page.getByRole('dialog', { name: 'Keranjang' });
        await expect(sheet.getByTestId('total-ongkir')).toHaveText('Rp 15.000');
        await expect(sheet.getByText('Ongkir Rp 15.000')).toBeVisible();
        await assertNoHorizontalScroll(page, vp.width);
        await expectNoContrastViolations(page);

        await sheet.getByRole('button', { name: 'Selesaikan pembelian' }).click();
        const confirm = page.getByRole('alertdialog');
        await expect(confirm.getByText(/termasuk ongkir Rp 15\.000/)).toBeVisible();
        await confirm.getByRole('button', { name: 'Ya, selesaikan' }).click();

        await page.waitForURL('**/selesai', { timeout: 15_000 });
        await expect(page.getByTestId('receipt-ongkir')).toHaveText('Rp 15.000');
        expect(rupiah(await page.getByTestId('receipt-total').textContent())).toBe(
          cart.totalBelanja,
        );
        await expectNoContrastViolations(page);
        await context.close();
      });
    }
  });
});
