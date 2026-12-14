import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { VIEWPORTS } from './helpers/axe.js';
import { assertNoHorizontalScroll } from './helpers/respondent.js';

async function openDashboard(browser, page, vp, { reduced = false } = {}) {
  await page.context().addCookies(await loginAdminCookies(browser));
  // Tinggi dibatasi agar selalu ada panel di bawah layar (dashboard tanpa panel ekspor lebih pendek).
  await page.setViewportSize({ width: vp.width, height: Math.min(vp.height, 600) });
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
}

test.describe('Admin: scroll reveal', () => {
  for (const vp of VIEWPORTS) {
    test(`panel di bawah layar muncul sekali saat di-scroll @ ${vp.name}`, async ({
      browser,
      page,
    }) => {
      await openDashboard(browser, page, vp);
      const pending = page.locator('.reveal-pending');
      // Panel terbawah (Kecenderungan belanja) belum terlihat: tersembunyi sampai di-scroll.
      await expect(pending.last()).toHaveCSS('opacity', '0');

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect(pending).toHaveCount(0);
      // Kelas bantu dicabut setelah transisi: tidak ada sisa transform.
      await expect(page.locator('.reveal')).toHaveCount(0);

      // Scroll naik lalu turun tidak menyembunyikan ulang.
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect(pending).toHaveCount(0);
      await assertNoHorizontalScroll(page, vp.width);
    });
  }

  test('reduced-motion: tidak ada yang disembunyikan', async ({ browser, page }) => {
    await openDashboard(browser, page, VIEWPORTS[0], { reduced: true });
    await expect(page.locator('.reveal-pending')).toHaveCount(0);
    await expect(page.getByTestId('profile-export')).toHaveCSS('opacity', '1');
  });
});
