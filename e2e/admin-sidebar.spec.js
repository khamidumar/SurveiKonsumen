import { expect, test } from '@playwright/test';

import { E2E_BASE_URL } from './helpers/e2e-env.js';
import { adminCredentials, loginAdminCookies } from './helpers/admin-session.js';

// Admin desktop memakai root 12 px (skala 75%): w-60 = 180 px, w-16 = 48 px.
const WIDE = 180;
const NARROW = 48;

const MENU = ['Dashboard', 'Soal', 'Produk', 'Responden', 'Pengaturan', 'Akun'];

async function sidebarWidth(page) {
  return page
    .locator('#admin-sidebar')
    .evaluate((el) => Math.round(el.getBoundingClientRect().width));
}

async function waitWidth(page, expected) {
  await expect.poll(() => sidebarWidth(page)).toBe(expected);
}

test.describe('Navigasi admin: sidebar desktop & menu bawah HP', () => {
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

  test('desktop: menu bawah HP tidak tampil', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/admin');
    await expect(page.getByRole('navigation', { name: 'Menu admin (bawah)' })).toBeHidden();
  });

  test('HP 360: menu bawah melayang dengan ikon dan popup sub-menu', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/admin');
    await expect(page.locator('#admin-sidebar')).toBeHidden();

    const bottom = page.getByRole('navigation', { name: 'Menu admin (bawah)' });
    await expect(bottom).toBeVisible();
    // 4 tujuan utama + Lainnya; label 11 px tampil utuh (tidak terpotong) di 360 px.
    for (const label of ['Dashboard', 'Soal', 'Produk', 'Responden', 'Lainnya']) {
      const role = label === 'Dashboard' ? 'link' : 'button';
      const item = bottom.getByRole(role, { name: label, exact: true });
      await expect(item).toBeVisible();
      await expect(item.locator('svg')).toHaveCount(1);
      const clipped = await item
        .locator('span')
        .evaluate((el) => el.scrollWidth > el.clientWidth || el.getBoundingClientRect().width > el.parentElement.clientWidth);
      expect(clipped, `label ${label} terpotong`).toBe(false);
    }
    const box = await bottom.boundingBox();
    expect(box && 740 - (box.y + box.height)).toBeGreaterThanOrEqual(8);

    await bottom.getByRole('button', { name: 'Produk', exact: true }).click();
    await expect(bottom.getByRole('button', { name: 'Produk', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    for (const sub of ['Daftar Produk', 'Impor Produk', 'Foto Massal']) {
      await expect(bottom.getByRole('link', { name: sub })).toBeInViewport();
    }
    await bottom.getByRole('link', { name: 'Impor Produk' }).click();
    await expect(page).toHaveURL(/\/admin\/produk\/impor$/);
    await expect(bottom.getByRole('link', { name: 'Impor Produk' })).toHaveCount(0);
    await expect(bottom.getByRole('button', { name: 'Produk', exact: true })).toHaveClass(
      /text-primary/,
    );

    await bottom.getByRole('button', { name: 'Soal', exact: true }).click();
    await expect(bottom.getByRole('link', { name: 'Impor Soal' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(bottom.getByRole('link', { name: 'Impor Soal' })).toHaveCount(0);
    await bottom.getByRole('button', { name: 'Soal', exact: true }).click();
    await page.locator('h1').first().click();
    await expect(bottom.getByRole('link', { name: 'Impor Soal' })).toHaveCount(0);

    // Data & Ekspor ada di popup Responden agar menu bawah tetap 5 kolom (area sentuh ≥ 44 px).
    await bottom.getByRole('button', { name: 'Responden', exact: true }).click();
    await bottom.getByRole('link', { name: 'Data & Ekspor' }).click();
    await expect(page).toHaveURL(/\/admin\/ekspor$/);
    await expect(bottom.getByRole('button', { name: 'Responden', exact: true })).toHaveClass(
      /text-primary/,
    );
    for (const item of await bottom.locator('ul > li:not([aria-hidden]) > :is(a, button)').all()) {
      expect((await item.boundingBox()).width).toBeGreaterThanOrEqual(44);
    }
    await bottom.getByRole('button', { name: 'Responden', exact: true }).click();
    await bottom.getByRole('link', { name: 'Daftar Responden' }).click();
    await expect(page).toHaveURL(/\/admin\/responden$/);

    // Lainnya: Pratinjau, Pengaturan, Akun. Fokus masuk ke popup; Escape mengembalikannya.
    const more = bottom.getByRole('button', { name: 'Lainnya', exact: true });
    await more.click();
    for (const sub of ['Pratinjau', 'Pengaturan', 'Akun']) {
      await expect(bottom.getByRole('link', { name: sub, exact: true })).toBeInViewport();
    }
    await expect(bottom.getByRole('link', { name: 'Pratinjau', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(more).toBeFocused();
    await more.click();
    await bottom.getByRole('link', { name: 'Pengaturan', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/pengaturan$/);
    await expect(more).toHaveClass(/text-primary/);

    const scrollWidth = await page.evaluate(() =>
      Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    );
    expect(scrollWidth).toBeLessThanOrEqual(362);
  });

  test('HP 360: Akun lewat menu Lainnya, Keluar ada di header', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/admin');
    const bottom = page.getByRole('navigation', { name: 'Menu admin (bawah)' });
    await bottom.getByRole('button', { name: 'Lainnya', exact: true }).click();
    await bottom.getByRole('link', { name: 'Akun', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/akun$/);
    await expect(bottom.getByRole('button', { name: 'Keluar' })).toHaveCount(0);
    const logout = page.locator('header').getByRole('button', { name: 'Keluar' });
    await expect(logout).toBeInViewport();
    await logout.click();
    await expect(page).toHaveURL(/\/admin\/login/);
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

  test('HP 360: penanda menu bawah berada di kolom menu aktif dan ikut berpindah', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/admin');
    const bottom = page.getByRole('navigation', { name: 'Menu admin (bawah)' });
    await expect(bottom).toBeVisible();
    const delta = (name, exact) =>
      page.evaluate(
        ({ label }) => {
          const nav = document.querySelector('nav[aria-label="Menu admin (bawah)"]');
          const m = nav.querySelector('ul > li[aria-hidden="true"]').getBoundingClientRect();
          const item = [...nav.querySelectorAll('ul > li:not([aria-hidden])')].find((li) =>
            li.textContent.trim().startsWith(label),
          );
          const r = item.getBoundingClientRect();
          return Math.abs(m.left + m.width / 2 - (r.left + r.width / 2));
        },
        { label: name, exact },
      );
    await settled(page);
    expect(await delta('Dashb')).toBeLessThanOrEqual(1.5);
    await bottom.getByRole('button', { name: 'Responden', exact: true }).click();
    await bottom.getByRole('link', { name: 'Daftar Responden' }).click();
    await expect(page).toHaveURL(/\/admin\/responden$/);
    await settled(page);
    expect(await delta('Respo')).toBeLessThanOrEqual(1.5);
    await bottom.getByRole('button', { name: 'Lainnya', exact: true }).click();
    await bottom.getByRole('link', { name: 'Akun', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/akun$/);
    await settled(page);
    expect(await delta('Lainnya')).toBeLessThanOrEqual(1.5);
  });
});
