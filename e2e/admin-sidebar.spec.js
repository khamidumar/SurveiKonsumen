import { expect, test } from '@playwright/test';

import { expectNoAxeViolations } from './helpers/axe.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import { adminCredentials, loginAdminCookies } from './helpers/admin-session.js';

// Admin desktop memakai root 12 px (skala 75%): w-60 = 180 px, w-16 = 48 px.
const WIDE = 180;
const NARROW = 48;

const MENU_BUTTON = 'button[aria-controls="admin-menu-sheet"]';
const MENU_SHEET = '#admin-menu-sheet';

const MENU = ['Dashboard', 'Soal', 'Produk', 'Responden', 'Pengaturan', 'Akun'];

/** Buka sheet menu HP lewat tombol Menu; mengembalikan tombol dan sheet-nya. */
async function openMobileMenu(page) {
  const fab = page.locator(MENU_BUTTON);
  await fab.click();
  const sheet = page.locator(MENU_SHEET);
  await expect(sheet).toBeVisible();
  return { fab, sheet };
}

async function sidebarWidth(page) {
  return page
    .locator('#admin-sidebar')
    .evaluate((el) => Math.round(el.getBoundingClientRect().width));
}

async function waitWidth(page, expected) {
  await expect.poll(() => sidebarWidth(page)).toBe(expected);
}

test.describe('Navigasi admin: sidebar desktop & sheet menu HP', () => {
  let adminCookies = [];

  test.beforeAll(async ({ browser }) => {
    adminCookies = await loginAdminCookies(browser);
  });

  test.beforeEach(async ({ context }) => {
    await context.addCookies(adminCookies);
  });

  test('login tidak menampilkan sidebar', async ({ page }) => {
    await page.context().clearCookies();
    await page.goto('/admin/login');
    await expect(page.getByRole('heading', { name: 'Masuk ke panel admin' })).toBeVisible();
    await expect(page.locator('#admin-sidebar')).toHaveCount(0);
  });

  test('desktop: cookie ciut lama diabaikan setelah login, label ikon muncul cepat saat ciut', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.context().clearCookies();
    await page.context().addCookies([
      {
        name: 'admin_sidebar',
        value: 'collapsed',
        domain: new URL(E2E_BASE_URL).hostname,
        path: '/admin',
      },
    ]);
    await page.goto('/admin/login');
    const { email, password } = adminCredentials();
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await waitWidth(page, WIDE);

    await page.getByRole('button', { name: /ciutkan menu/i }).click();
    await waitWidth(page, NARROW);
    await page.getByRole('link', { name: 'Produk' }).hover();
    await expect(page.getByRole('tooltip', { name: 'Produk' })).toBeVisible({ timeout: 400 });
  });

  test('tanpa sesi, /admin dialihkan ke login', async ({ page }) => {
    await page.context().clearCookies();
    await page.goto('/admin/pengaturan');
    await expect(page).toHaveURL(/\/admin\/login(\?|$)/);
  });

  test('skala admin: root 12 px di desktop, 16 px di HP', async ({ page }) => {
    const rootFontSize = () =>
      page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/admin');
    await expect(page.locator('#admin-sidebar')).toBeVisible();
    await expect.poll(rootFontSize).toBe('12px');

    await page.setViewportSize({ width: 360, height: 740 });
    await expect.poll(rootFontSize).toBe('16px');
  });

  test('desktop: besar → ciut → tetap ciut setelah reload → besar', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/admin');
    const nav = page.getByRole('navigation', { name: 'Menu admin' });

    await waitWidth(page, WIDE);
    for (const label of MENU) {
      const link = nav.getByRole('link', { name: label });
      await expect(link).toBeVisible();
      await expect(link.locator('svg')).toHaveCount(1);
      await expect(link.getByText(label)).toBeVisible();
    }
    // Di desktop, Data & Ekspor berdiri sendiri tepat setelah Responden.
    await expect(nav.getByRole('link', { name: 'Data & Ekspor' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await page.getByRole('button', { name: 'Ciutkan menu' }).click();
    await waitWidth(page, NARROW);
    const labelWidth = await nav
      .getByRole('link', { name: 'Soal' })
      .locator('span')
      .evaluate((el) => el.getBoundingClientRect().width);
    expect(labelWidth).toBeLessThanOrEqual(1);
    await expect(nav.getByRole('link', { name: 'Soal' })).toBeVisible();

    await page.reload();
    await waitWidth(page, NARROW);
    await expect(page.getByRole('button', { name: 'Besarkan menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    await page.getByRole('button', { name: 'Besarkan menu' }).click();
    await waitWidth(page, WIDE);
  });

  test('desktop: tombol Menu HP tidak tampil', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/admin');
    await expect(page.locator('#admin-sidebar')).toBeVisible();
    await expect(page.locator(MENU_BUTTON)).toBeHidden();
    await expect(page.locator(MENU_SHEET)).toBeHidden();
  });

  test('HP 360: hanya satu tombol ikon Menu di kanan bawah, sheet tertutup', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/admin');
    await expect(page.locator('#admin-sidebar')).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Menu admin (bawah)' })).toHaveCount(0);

    const fab = page.locator(MENU_BUTTON);
    await expect(fab).toBeVisible();
    await expect(fab).toHaveText('');
    await expect(fab).toHaveAccessibleName('Menu');
    await expect(fab).toHaveAttribute('aria-expanded', 'false');
    // Dua ikon (grid dan silang) bertumpuk dan dekoratif; nama tombol dari aria-label.
    await expect(fab.locator('svg[aria-hidden="true"]')).toHaveCount(2);
    const box = await fab.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(360 - (box.x + box.width)).toBeGreaterThanOrEqual(8);
    expect(740 - (box.y + box.height)).toBeGreaterThanOrEqual(8);
    expect(box.x).toBeGreaterThan(180);
    await expect(page.locator(MENU_SHEET)).toBeHidden();
  });

  test('HP 360: sheet menu: kelompok, sub-halaman dua langkah, terakhir dibuka', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/admin');
    const { fab, sheet } = await openMobileMenu(page);
    await expect(fab).toHaveAccessibleName('Tutup menu');
    await expect(fab).toHaveAttribute('aria-expanded', 'true');
    // Fokus awal di menu aktif (Dashboard), bukan di kolom isian.
    await expect(sheet.getByRole('link', { name: 'Dashboard' })).toBeFocused();
    await expect(sheet.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    for (const group of ['Terakhir dibuka', 'Utama', 'Kelola', 'Data', 'Sistem']) {
      await expect(sheet.getByText(group, { exact: true })).toBeVisible();
    }
    await expect(sheet.getByText(/Belum ada\. Halaman yang Anda buka/)).toBeVisible();
    for (const label of ['Dashboard', 'Responden', 'Data & Ekspor', 'Pratinjau', 'Pengaturan', 'Akun']) {
      await expect(sheet.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
    for (const label of ['Soal', 'Produk']) {
      await expect(sheet.getByRole('button', { name: new RegExp(`^${label} 3 halaman$`) })).toBeVisible();
    }
    for (const tile of await sheet.locator('[data-menu-tile]').all()) {
      const t = await tile.boundingBox();
      expect(t.width).toBeGreaterThanOrEqual(44);
      expect(t.height).toBeGreaterThanOrEqual(44);
      expect(t.x).toBeGreaterThanOrEqual(0);
      expect(t.x + t.width).toBeLessThanOrEqual(360);
    }

    // Masuk ke Produk: judul berganti, tombol Menu (kembali) terfokus.
    await sheet.getByRole('button', { name: /^Produk 3 halaman$/ }).click();
    await expect(sheet.getByRole('heading', { name: 'Produk' })).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Menu', exact: true })).toBeFocused();
    for (const sub of ['Daftar Produk', 'Impor Produk', 'Foto Massal']) {
      await expect(sheet.getByRole('link', { name: sub })).toBeVisible();
    }
    await sheet.getByRole('button', { name: 'Menu', exact: true }).click();
    await expect(sheet.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
    await expect(sheet.getByRole('button', { name: /^Produk 3 halaman$/ })).toBeFocused();

    await sheet.getByRole('button', { name: /^Produk 3 halaman$/ }).click();
    await sheet.getByRole('link', { name: 'Impor Produk' }).click();
    await expect(page).toHaveURL(/\/admin\/produk\/impor$/);
    await expect(sheet).toBeHidden();
    await expect(fab).toBeFocused();
    await expect(fab).toHaveAccessibleName('Menu');

    // Buka lagi: Produk ditandai aktif, Dashboard muncul di Terakhir dibuka.
    await fab.click();
    await expect(sheet.getByRole('button', { name: /^Produk 3 halaman$/ })).toHaveAttribute(
      'data-active',
      'true',
    );
    await expect(sheet.getByRole('button', { name: /^Produk 3 halaman$/ })).toBeFocused();
    const recent = sheet.getByRole('list', { name: 'Terakhir dibuka' });
    await expect(recent.getByRole('link')).toHaveText(['Dashboard']);
    await recent.getByRole('link', { name: 'Dashboard' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(sheet).toBeHidden();

    // Data & Ekspor dan Akun berdiri sendiri di sheet.
    await fab.click();
    await sheet.getByRole('link', { name: 'Data & Ekspor', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/ekspor$/);
    await fab.click();
    await expect(sheet.getByRole('link', { name: 'Data & Ekspor', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await sheet.getByRole('link', { name: 'Pengaturan', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/pengaturan$/);

    const scrollWidth = await page.evaluate(() =>
      Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    );
    expect(scrollWidth).toBeLessThanOrEqual(362);
  });

  test('HP 360: Escape, ketuk latar, dan tarik ke bawah menutup sheet; latar inert saat terbuka', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/admin');
    const { fab, sheet } = await openMobileMenu(page);
    await expect(page.locator('#admin-root > main')).toHaveAttribute('inert', '');
    // Tab tidak pernah keluar dari sheet dan tombolnya.
    for (let i = 0; i < 20; i += 1) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(
        () =>
          document.activeElement === document.body ||
          Boolean(document.activeElement.closest('#admin-menu-sheet, .menu-fab')),
      );
      expect(inside, `Tab ke-${i + 1} keluar dari sheet`).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(fab).toBeFocused();
    await expect(page.locator('#admin-root > main')).not.toHaveAttribute('inert', /.*/);

    await fab.click();
    await expect(sheet).toBeVisible();
    await page.mouse.click(20, 120);
    await expect(sheet).toBeHidden();

    await fab.click();
    await expect(sheet).toBeVisible();
    await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running'));
    const grab = await sheet.locator('.menu-grab').boundingBox();
    await page.mouse.move(grab.x + grab.width / 2, grab.y + grab.height / 2);
    await page.mouse.down();
    await page.mouse.move(grab.x + grab.width / 2, grab.y + 160, { steps: 6 });
    await page.mouse.up();
    await expect(sheet).toBeHidden();
    await expect(fab).toHaveAttribute('aria-expanded', 'false');
  });

  test('HP 360: gerak menyala, dan mati total bila pengguna meminta gerak dikurangi', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/admin');
    const fab = page.locator(MENU_BUTTON);
    await fab.click();
    const running = () =>
      page.evaluate(
        () =>
          document
            .querySelector('#admin-menu-sheet')
            .getAnimations({ subtree: true })
            .filter((a) => a instanceof CSSAnimation && a.playState === 'running').length,
      );
    expect(await running(), 'menu muncul berurutan').toBeGreaterThan(0);
    await page.keyboard.press('Escape');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await fab.click();
    await expect(page.locator(MENU_SHEET)).toBeVisible();
    expect(await running()).toBe(0);
    const transition = await page
      .locator(MENU_SHEET)
      .evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(parseFloat(transition)).toBeLessThan(0.001);
  });

  test('HP 360: Akun lewat sheet menu, Keluar ada di header', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/admin');
    const { sheet } = await openMobileMenu(page);
    await sheet.getByRole('link', { name: 'Akun', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/akun$/);
    await expect(sheet.getByRole('button', { name: 'Keluar' })).toHaveCount(0);
    const logout = page.locator('header').getByRole('button', { name: 'Keluar' });
    await expect(logout).toBeInViewport();
    await logout.click();
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test('HP 360: sheet terbuka tanpa pelanggaran aksesibilitas (terang dan gelap)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/admin');
    for (const theme of ['terang', 'gelap']) {
      if (theme === 'gelap') {
        await page.getByRole('button', { name: 'Ganti ke tema gelap' }).click();
      }
      const { sheet } = await openMobileMenu(page);
      await expectNoAxeViolations(page);
      await sheet.getByRole('button', { name: /^Soal 3 halaman$/ }).click();
      await expectNoAxeViolations(page);
      await page.keyboard.press('Escape');
      await expect(sheet).toBeHidden();
    }
  });

  test('tombol Keluar mengakhiri sesi', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/admin');
    await expect(
      page.locator('#admin-sidebar').getByRole('button', { name: 'Keluar' }),
    ).toHaveCount(0);
    await page.locator('header').getByRole('button', { name: 'Keluar' }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login/);
  });
  const SIDE_MARK = '#admin-sidebar ul > li[aria-hidden="true"]:last-child';

  async function settled(page) {
    await page.waitForFunction(
      () =>
        !document
          .querySelector('#admin-root')
          .getAnimations({ subtree: true })
          .some((a) => a instanceof CSSTransition && a.playState === 'running'),
    );
  }

  async function markerCenterDelta(page, linkName) {
    return page.evaluate(
      ({ mark, name }) => {
        const m = document.querySelector(mark).getBoundingClientRect();
        const link = [...document.querySelectorAll('#admin-sidebar nav a')].find(
          (a) => a.textContent.trim() === name,
        );
        const l = link.closest('li').getBoundingClientRect();
        return Math.abs(m.top + m.height / 2 - (l.top + l.height / 2));
      },
      { mark: SIDE_MARK, name: linkName },
    );
  }

  test('desktop: penanda aktif meluncur ke menu baru (lebar dan ciut), tidak beranimasi saat dibuka', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/admin/pengaturan');
    await expect(page.locator(SIDE_MARK)).toHaveCount(1);
    await page.waitForTimeout(150);
    // Pemuatan pertama: penanda langsung di tempatnya, tanpa transisi berjalan.
    expect(await page.locator(SIDE_MARK).evaluate((el) => el.getAnimations().length)).toBe(0);
    expect(await markerCenterDelta(page, 'Pengaturan')).toBeLessThanOrEqual(1.5);

    const nav = page.getByRole('navigation', { name: 'Menu admin' });
    await nav.getByRole('link', { name: 'Responden' }).click();
    await expect(page).toHaveURL(/\/admin\/responden$/);
    await page.waitForTimeout(60);
    // Sedang meluncur: ada transisi berjalan pada penanda.
    expect(
      await page
        .locator(SIDE_MARK)
        .evaluate((el) => el.getAnimations().some((a) => a.playState === 'running')),
    ).toBe(true);
    await settled(page);
    expect(await markerCenterDelta(page, 'Responden')).toBeLessThanOrEqual(1.5);

    await page.getByRole('button', { name: 'Ciutkan menu' }).click();
    await waitWidth(page, NARROW);
    await settled(page);
    await nav.getByRole('link', { name: 'Soal' }).click();
    await expect(page).toHaveURL(/\/admin\/soal$/);
    await settled(page);
    expect(await markerCenterDelta(page, 'Soal')).toBeLessThanOrEqual(1.5);
    await expect(nav.getByRole('link', { name: 'Soal' })).toHaveAttribute('aria-current', 'page');
  });
});
