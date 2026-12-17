import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { expectNoAxeViolations, VIEWPORTS } from './helpers/axe.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import { muteRealtime } from './helpers/realtime.js';
import {
  deleteRespondent,
  registerViaApi,
  setRespondentStatus,
  setSurveyOpen,
} from './helpers/respondent.js';

/**
 * R11: axe WCAG 2.1 A/AA di semua halaman responden dan admin, pada 360 dan 1280 px.
 * Sebelumnya e2e hanya memeriksa aturan kontras.
 */
const PUBLIC_ROUTES = [
  '/',
  '/mulai',
  '/lanjutkan',
  '/ditutup',
  '/admin/login',
  '/admin/lupa-password',
  '/admin/reset-password',
];
const ADMIN_ROUTES = [
  '/admin',
  '/admin/soal',
  '/admin/soal/impor',
  '/admin/soal/gambar-massal',
  '/admin/produk',
  '/admin/produk/impor',
  '/admin/produk/foto-massal',
  '/admin/responden',
  '/admin/pengaturan',
  '/admin/akun',
  '/admin/akun/akses',
  '/admin/pratinjau',
];

async function scan(page, vp, route) {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await muteRealtime(page);
  await page.goto(route);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('h1').first()).toBeVisible();
  // Animasi pembuka beranda: pindai keadaan diam, bukan bingkai yang sedang memudar.
  await expect(page.getByTestId('intro-box')).toHaveCount(0, { timeout: 5_000 });
  await expectNoAxeViolations(page);
}

/** Responden yang sudah checkout lewat API: punya halaman survei, belanja, dan struk. */
async function respondentAt(browser, status) {
  const r = await registerViaApi(browser, { nama: `Uji Aksesibilitas ${status}` });
  if (status === 'SURVEYING') return r;
  await setRespondentStatus(r.id, 'SHOPPING');
  const ctx = await browser.newContext({ baseURL: E2E_BASE_URL });
  await ctx.addCookies(r.cookies);
  const { products } = await (await ctx.request.get('/api/shop/catalog')).json();
  if (status === 'COMPLETED') {
    const headers = { origin: E2E_BASE_URL };
    // Urutan katalog acak per responden dan ada produk di atas saldo awal: ambil yang termurah.
    const price = (p) => p.hargaEfektif + p.ongkir;
    const cheapest = products.reduce((a, b) => (price(b) < price(a) ? b : a));
    const put = await ctx.request.put(`/api/shop/cart/items/${cheapest.id}`, {
      headers,
      data: { qty: 1 },
    });
    expect(put.ok(), `tambah ke keranjang gagal: ${put.status()}`).toBeTruthy();
    const res = await ctx.request.post('/api/shop/checkout', { headers });
    expect(res.ok(), `checkout gagal: ${res.status()}`).toBeTruthy();
  }
  await ctx.close();
  return r;
}

test.describe('Aksesibilitas WCAG 2.1 AA (axe)', () => {
  const created = [];
  test.beforeAll(() => setSurveyOpen(true));
  test.afterAll(async () => {
    for (const id of created) await deleteRespondent(id);
  });

  for (const vp of VIEWPORTS) {
    for (const route of PUBLIC_ROUTES) {
      test(`${route} @ ${vp.name}`, async ({ page }) => scan(page, vp, route));
    }

    for (const [status, route] of [
      ['SURVEYING', '/survei'],
      ['SHOPPING', '/belanja'],
      ['COMPLETED', '/selesai'],
    ]) {
      test(`${route} @ ${vp.name}`, async ({ browser, context, page }) => {
        const r = await respondentAt(browser, status);
        created.push(r.id);
        await context.addCookies(r.cookies);
        await scan(page, vp, route);
      });
    }

    test.describe(`admin @ ${vp.name}`, () => {
      test.beforeEach(async ({ browser, context }) => {
        await context.addCookies(await loginAdminCookies(browser));
      });
      for (const route of ADMIN_ROUTES) {
        test(`${route} @ ${vp.name}`, async ({ page }) => scan(page, vp, route));
      }
      test(`/admin/responden/:id @ ${vp.name}`, async ({ browser, page }) => {
        const r = await respondentAt(browser, 'COMPLETED');
        created.push(r.id);
        await scan(page, vp, `/admin/responden/${r.id}`);
      });
    });
  }
});
