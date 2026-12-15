import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  registerViaApi,
  setRespondentStatus,
  setSurveyOpen,
} from './helpers/respondent.js';

const VIEWPORTS = [
  { width: 360, height: 740 },
  { width: 1280, height: 800 },
];

/** Tepat satu logo yang terlihat, gambarnya benar-benar termuat (bukan ikon rusak). */
async function expectLogo(page) {
  const logo = page.locator('img[src="/logo.png"]:visible');
  await expect(logo).toHaveCount(1);
  await expect.poll(() => logo.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
}

async function openWith(browser, cookies, viewport) {
  const context = await browser.newContext({ baseURL: E2E_BASE_URL, viewport });
  await context.addCookies(cookies);
  return { context, page: await context.newPage() };
}

test.describe('Logo aplikasi', () => {
  let respondent;
  let adminCookies;

  test.beforeAll(async ({ browser }) => {
    await setSurveyOpen(true);
    respondent = await registerViaApi(browser, { nama: 'Lina Logo Uji' });
    adminCookies = await loginAdminCookies(browser);
  });

  test.afterAll(async () => {
    await deleteRespondent(respondent?.id);
  });

  test('ikon tab tersedia', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.png');
    const res = await page.request.get('/favicon.png');
    expect(res.headers()['content-type']).toBe('image/png');
  });

  for (const viewport of VIEWPORTS) {
    test(`@ ${viewport.width}: halaman publik`, async ({ page }) => {
      await page.setViewportSize(viewport);
      for (const path of ['/', '/mulai', '/lanjutkan']) {
        await page.goto(path);
        await expectLogo(page);
        await assertNoHorizontalScroll(page, viewport.width);
      }
    });

    test(`@ ${viewport.width}: header survei dan belanja`, async ({ browser }) => {
      const { context, page } = await openWith(browser, respondent.cookies, viewport);
      for (const [status, path] of [
        ['SURVEYING', '/petunjuk'],
        ['SHOPPING', '/simulasi'],
      ]) {
        await setRespondentStatus(respondent.id, status);
        await page.goto(path);
        await expectLogo(page);
        // Tombol salin di ujung kanan header tidak boleh terdorong keluar layar.
        const copy = await page.getByRole('button', { name: 'Salin kode lanjut' }).boundingBox();
        expect(copy.x + copy.width).toBeLessThanOrEqual(viewport.width);
        await assertNoHorizontalScroll(page, viewport.width);
      }
      await context.close();
    });

    test(`@ ${viewport.width}: admin`, async ({ browser }) => {
      const anon = await openWith(browser, [], viewport);
      await anon.page.goto('/admin/login');
      await expectLogo(anon.page);
      await anon.context.close();

      const { context, page } = await openWith(browser, adminCookies, viewport);
      await page.goto('/admin');
      await expectLogo(page);
      await assertNoHorizontalScroll(page, viewport.width);
      if (viewport.width >= 768) {
        await page.getByRole('button', { name: /ciutkan menu/i }).click();
        await expectLogo(page);
        const offCenter = async () => {
          const side = await page.locator('#admin-sidebar').boundingBox();
          const logo = await page.locator('#admin-sidebar img').boundingBox();
          return Math.round(logo.x + logo.width / 2 - (side.x + side.width / 2));
        };
        // Tunggu animasi lebar sidebar selesai sebelum menilai posisi.
        await expect.poll(offCenter, { message: 'logo sidebar ciut harus di tengah' }).toBe(0);
      }
      await context.close();
    });
  }

  test('@ 360: halaman survei ditutup', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS[0]);
    await setSurveyOpen(false);
    try {
      await page.goto('/ditutup');
      await expectLogo(page);
    } finally {
      await setSurveyOpen(true);
    }
  });
});
