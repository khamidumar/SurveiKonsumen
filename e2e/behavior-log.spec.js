import { expect, test } from '@playwright/test';

import { VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import { deleteRespondent, registerViaApi, setRespondentStatus } from './helpers/respondent.js';

const CLIENT_TYPES = [
  'PRODUCT_VIEW_OPEN',
  'PRODUCT_VIEW_CLOSE',
  'CATEGORY_FILTER',
  'CHECKOUT_CONFIRM_OPEN',
  'CHECKOUT_CONFIRM_CANCEL',
];
const created = [];

async function eventsOf(respondentId) {
  return withTestDb(async (db) => {
    const { rows } = await db.query(
      `SELECT type, product_id, duration_ms, meta FROM behavior_events
        WHERE respondent_id = $1 ORDER BY server_ts, id`,
      [respondentId],
    );
    return rows;
  });
}

const clientEvents = async (id) =>
  (await eventsOf(id)).filter((e) => CLIENT_TYPES.includes(e.type));

/** Responden SHOPPING dengan halaman /belanja terbuka. */
async function openShop(browser, vp, nama) {
  const r = await registerViaApi(browser, { nama });
  created.push(r.id);
  await setRespondentStatus(r.id, 'SHOPPING');
  const context = await browser.newContext({ baseURL: E2E_BASE_URL });
  await context.addCookies(r.cookies);
  const page = await context.newPage();
  page.on('dialog', (dialog) => dialog.accept());
  await page.setViewportSize({ width: vp.width, height: vp.height });
  return { id: r.id, context, page };
}

const cardsOf = (page) => page.locator('article[data-product-kode]');

test.describe('Log perilaku E2E', () => {
  test.beforeAll(async () => {
    await withTestDb((db) =>
      db.query('UPDATE settings SET survey_open = true, saldo_awal = 2000000 WHERE id = 1'),
    );
  });

  test.afterAll(async () => {
    for (const id of created) await deleteRespondent(id);
  });

  for (const vp of VIEWPORTS) {
    const label = vp.width === 360 ? 'Ponsel' : 'Desktop';

    test(`urutan event klien dan server sampai checkout @ ${vp.name}`, async ({ browser }) => {
      const { id, context, page } = await openShop(browser, vp, `Uji Log Urutan ${label}`);
      await page.goto('/belanja');
      const cards = cardsOf(page);
      await expect(cards.first()).toBeVisible();

      // Quick view: buka, tunggu, tutup → OPEN lalu CLOSE dengan durasi.
      await cards
        .first()
        .getByRole('button', { name: /^Lihat detail/ })
        .click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await page.waitForTimeout(300);
      await dialog.getByRole('button', { name: 'Tutup' }).click();
      await expect(dialog).toBeHidden();

      const chips = page.getByRole('group', { name: 'Filter kategori' }).getByRole('button');
      const kategori = (await chips.nth(1).textContent()).trim();
      await chips.nth(1).click();
      await chips.nth(1).click(); // kategori sama: tidak dicatat ulang
      await chips.first().click();

      await cards
        .first()
        .getByRole('button', { name: /^Tambah/ })
        .click();
      await expect(page.getByRole('button', { name: /^Keranjang 1 barang/ })).toBeVisible();
      await page.getByRole('button', { name: /^Keranjang 1 barang/ }).click();
      const buy = page.getByRole('button', { name: 'Selesaikan pembelian' });
      await expect(buy).toBeEnabled();
      await buy.click();
      await page.getByRole('alertdialog').getByRole('button', { name: 'Batal' }).click();
      await expect(page.getByRole('alertdialog')).toBeHidden();
      await buy.click();
      await page.getByRole('alertdialog').getByRole('button', { name: 'Ya, selesaikan' }).click();
      await page.waitForURL('**/selesai', { timeout: 15_000 });

      // Antrean dikirim sebelum checkout, jadi event terakhir tidak hilang setelah COMPLETED.
      const all = await eventsOf(id);
      const client = all.filter((e) => CLIENT_TYPES.includes(e.type));
      expect(client.map((e) => e.type)).toEqual([
        'PRODUCT_VIEW_OPEN',
        'PRODUCT_VIEW_CLOSE',
        'CATEGORY_FILTER',
        'CATEGORY_FILTER',
        'CHECKOUT_CONFIRM_OPEN',
        'CHECKOUT_CONFIRM_CANCEL',
        'CHECKOUT_CONFIRM_OPEN',
      ]);
      expect(client[0].product_id).toBeTruthy();
      expect(client[1].product_id).toBe(client[0].product_id);
      expect(client[1].duration_ms).toBeGreaterThanOrEqual(300);
      expect(client[2].meta).toEqual({ kategori });
      expect(client[3].meta).toEqual({ kategori: 'Semua' });

      const types = all.map((e) => e.type);
      expect(types.indexOf('CART_ADD')).toBeGreaterThan(-1);
      expect(types.lastIndexOf('CHECKOUT_CONFIRM_OPEN')).toBeLessThan(
        types.indexOf('CHECKOUT_SUCCESS'),
      );
      expect(types.slice(-2)).toEqual(['STAGE_COMPLETE', 'CHECKOUT_SUCCESS']);
      await context.close();
    });

    test(`tab disembunyikan saat quick view terbuka: sendBeacon mengirim OPEN + CLOSE @ ${vp.name}`, async ({
      browser,
    }) => {
      const { id, context, page } = await openShop(browser, vp, `Uji Log Beacon ${label}`);
      await page.goto('/belanja');
      await cardsOf(page)
        .nth(1)
        .getByRole('button', { name: /^Lihat detail/ })
        .click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.waitForTimeout(200);

      await page.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          get: () => 'hidden',
        });
        document.dispatchEvent(new Event('visibilitychange'));
      });

      await expect
        .poll(async () => (await clientEvents(id)).map((e) => e.type), { timeout: 10_000 })
        .toEqual(['PRODUCT_VIEW_OPEN', 'PRODUCT_VIEW_CLOSE']);
      const [open, close] = await clientEvents(id);
      expect(close.product_id).toBe(open.product_id);
      expect(close.duration_ms).toBeGreaterThanOrEqual(200);

      // Kembali ke tab dengan quick view masih terbuka: sisa waktu lihat ikut tercatat.
      await page.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          get: () => 'visible',
        });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await page.waitForTimeout(300);
      const dialog = page.getByRole('dialog');
      await dialog.getByRole('button', { name: 'Tutup' }).click();
      await expect(dialog).toBeHidden();
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));

      await expect
        .poll(async () => (await clientEvents(id)).map((e) => e.type), { timeout: 10_000 })
        .toEqual([
          'PRODUCT_VIEW_OPEN',
          'PRODUCT_VIEW_CLOSE',
          'PRODUCT_VIEW_OPEN',
          'PRODUCT_VIEW_CLOSE',
        ]);
      expect((await clientEvents(id))[3].duration_ms).toBeGreaterThanOrEqual(300);
      await context.close();
    });

    test(`UI tetap responsif saat /api/events gagal @ ${vp.name}`, async ({ browser }) => {
      const { context, page } = await openShop(browser, vp, `Uji Log Blokir ${label}`);
      let blocked = 0;
      await page.route('**/api/events', async (route) => {
        blocked += 1;
        await route.abort('failed');
      });
      await page.goto('/belanja');

      const cards = cardsOf(page);
      await cards
        .first()
        .getByRole('button', { name: /^Lihat detail/ })
        .click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible({ timeout: 3000 });
      await dialog.getByRole('button', { name: 'Tutup' }).click();
      await expect(dialog).toBeHidden();

      await cards
        .first()
        .getByRole('button', { name: /^Tambah/ })
        .click();
      await expect(cards.first().getByRole('button', { name: /^Tambah lagi \(1\)/ })).toBeVisible({
        timeout: 3000,
      });
      await page.getByRole('button', { name: /^Keranjang 1 barang/ }).click();
      await page.getByRole('button', { name: 'Selesaikan pembelian' }).click();
      await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 3000 });
      await page.getByRole('alertdialog').getByRole('button', { name: 'Ya, selesaikan' }).click();
      // Pengiriman event yang gagal tidak menghalangi checkout.
      await page.waitForURL('**/selesai', { timeout: 10_000 });
      expect(blocked).toBeGreaterThan(0);
      await context.close();
    });
  }
});
