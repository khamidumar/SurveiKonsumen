import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { VIEWPORTS } from './helpers/axe.js';
import { deleteRespondent, registerViaApi, setSurveyOpen } from './helpers/respondent.js';

const created = [];

async function register(browser, nama) {
  const respondent = await registerViaApi(browser, { nama });
  created.push(respondent.id);
  return respondent;
}

/** Buka halaman admin dan tunggu sinyal realtime tersambung. */
async function openLive(page, path) {
  const stream = page.waitForResponse(
    (res) => res.url().endsWith('/api/admin/stream') && res.status() === 200,
  );
  await page.goto(path);
  await stream;
  await page.evaluate(() => (window.__tanpaReload = true));
}

/** Sinyal dikirim paling banyak tiap 10 detik, jadi batas tunggu harus di atasnya. */
const SIGNAL_TIMEOUT = 20_000;

test.describe('Admin: auto-refresh lewat SSE', () => {
  test.describe.configure({ timeout: 90_000 });
  test.beforeAll(async () => setSurveyOpen(true));
  test.afterAll(async () => {
    for (const id of created) await deleteRespondent(id);
  });

  for (const vp of VIEWPORTS) {
    test(`responden baru muncul tanpa reload @ ${vp.name}`, async ({ browser, page }) => {
      await page.context().addCookies(await loginAdminCookies(browser));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const label = vp.width < 768 ? 'Ponsel' : 'Laptop';

      await openLive(page, '/admin');
      const progress = page.getByRole('region', { name: 'Responden selesai' });
      const total = async () =>
        Number((await progress.getByText(/dari .* responden/).innerText()).match(/dari (\d+)/)[1]);
      const before = await total();
      await register(browser, `Sinta Dasbor ${label}`);
      await expect.poll(total, { timeout: SIGNAL_TIMEOUT }).toBe(before + 1);
      expect(await page.evaluate(() => window.__tanpaReload)).toBe(true);

      await openLive(page, '/admin/responden');
      const nama = `Bima Daftar ${label}`;
      await expect(page.getByRole('heading', { name: 'Data Responden' })).toBeVisible();
      await register(browser, nama);
      await expect(page.getByText(nama).locator('visible=true').first()).toBeVisible({
        timeout: SIGNAL_TIMEOUT,
      });
      expect(await page.evaluate(() => window.__tanpaReload)).toBe(true);
    });
  }
});
