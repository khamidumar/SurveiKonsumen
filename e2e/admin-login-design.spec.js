import { expect, test } from '@playwright/test';

import { adminCredentials, resetAdminAccount } from './helpers/admin-session.js';
import { VIEWPORTS } from './helpers/axe.js';
import { assertNoHorizontalScroll } from './helpers/respondent.js';

/**
 * Desain login "tinta & biru dtech" (docs/DECISIONS.md 2026-12-16): font, tombol mata,
 * squash & splash tombol Masuk, dan animasi masuk bergilir setelah login berhasil.
 */
const LOGO_BLUE = 'rgb(0, 143, 205)';
let ipCount = 0;

async function openLogin(page, vp, { reduced = false } = {}) {
  // IP tersendiri agar tidak memakan kuota login 5×/menit milik spec form login lain.
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': `10.98.0.${(ipCount++ % 250) + 1}` });
  await page.setViewportSize({ width: vp.width, height: vp.height });
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/admin/login');
  await expect(page.getByRole('heading', { name: 'Masuk ke panel admin' })).toBeVisible();
}

const fontOf = (locator) => locator.evaluate((el) => getComputedStyle(el).fontFamily);

test.describe('Login admin: desain tinta & biru dtech', () => {
  for (const vp of VIEWPORTS) {
    test(`font, warna, dan tata letak @ ${vp.name}`, async ({ page }) => {
      await openLogin(page, vp);
      expect(await fontOf(page.getByRole('heading', { level: 1 }))).toContain(
        'Bricolage Grotesque Variable',
      );
      expect(await fontOf(page.getByText('Email', { exact: true }))).toContain(
        'Space Grotesk Variable',
      );
      await expect(page.getByRole('button', { name: 'Masuk' })).toHaveCSS(
        'background-color',
        LOGO_BLUE,
      );
      await assertNoHorizontalScroll(page, vp.width);
      // Tombol utama dan tombol mata tetap terjangkau jempol.
      for (const name of ['Masuk', 'Tampilkan password']) {
        const box = await page.getByRole('button', { name }).boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
    });

    test(`tombol mata menampilkan dan menyembunyikan password @ ${vp.name}`, async ({ page }) => {
      await openLogin(page, vp);
      const input = page.getByLabel('Password');
      await input.fill('rahasia123');
      await expect(input).toHaveAttribute('type', 'password');

      await page.getByRole('button', { name: 'Tampilkan password' }).click();
      await expect(input).toHaveAttribute('type', 'text');
      await expect(input).toBeFocused();
      await expect(page.getByRole('button', { name: 'Sembunyikan password' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );

      await page.getByRole('button', { name: 'Sembunyikan password' }).press('Enter');
      await expect(input).toHaveAttribute('type', 'password');
    });

    test(`tekan Masuk memunculkan splash lalu bersih @ ${vp.name}`, async ({ page }) => {
      await openLogin(page, vp);
      // Form kosong: validasi bawaan menahan kiriman, tapi umpan balik tekan tetap muncul.
      await page.getByRole('button', { name: 'Masuk' }).click();
      await expect(page.locator('.auth-splash i').first()).toBeAttached();
      await expect(page.locator('.auth-splash i')).toHaveCount(0, { timeout: 3000 });
      await expect(page.locator('.auth-flash')).toHaveCount(0);
    });

    test(`reduced-motion: tanpa splash @ ${vp.name}`, async ({ page }) => {
      await openLogin(page, vp, { reduced: true });
      await page.getByRole('button', { name: 'Masuk' }).click();
      await expect(page.locator('.auth-splash i')).toHaveCount(0);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('opacity', '1');
    });
  }

  test('login berhasil: menu dan isi admin masuk bergilir sekali', async ({ page }) => {
    await resetAdminAccount();
    const { email, password } = adminCredentials();
    await openLogin(page, VIEWPORTS[1]);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Masuk' }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.locator('#admin-root')).toHaveClass(/admin-entry/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    // Kelas dicabut setelah 1,4 dtk: pindah halaman berikutnya tidak beranimasi masuk lagi.
    await expect(page.locator('#admin-root')).not.toHaveClass(/admin-entry/, { timeout: 4000 });
  });
});
