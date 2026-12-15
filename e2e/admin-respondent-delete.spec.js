import { expect, test } from '@playwright/test';

import { adminCredentials, loginAdminCookies } from './helpers/admin-session.js';
import { expectNoContrastViolations, VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  registerViaApi,
} from './helpers/respondent.js';

const NAMES = ['Hapus Satu Uji', 'Hapus Dua Uji', 'Hapus Tiga Uji'];
let people = [];

const exists = (id) =>
  withTestDb(async (db) => {
    const { rows } = await db.query('SELECT 1 FROM respondents WHERE id = $1', [id]);
    return rows.length === 1;
  });

// Menunggu respons yang sudah terfilter: filter diterapkan setelah jeda dan mengosongkan pilihan.
async function searchByName(page, q) {
  const filtered = page.waitForResponse((r) => new URL(r.url()).searchParams.get('q') === q);
  await page.getByLabel('Cari nama').fill(q);
  await filtered;
}

test.describe('Admin: hapus responden terpilih', () => {
  test.beforeEach(async ({ browser }) => {
    await withTestDb((db) => db.query('UPDATE settings SET survey_open = true WHERE id = 1'));
    people = [];
    for (const nama of NAMES) people.push(await registerViaApi(browser, { nama }));
  });

  test.afterEach(async () => {
    for (const p of people) await deleteRespondent(p.id);
  });

  for (const vp of VIEWPORTS) {
    test(`centang, konfirmasi, hapus hanya yang dipilih @ ${vp.name}`, async ({
      browser,
      page,
    }) => {
      await page.context().addCookies(await loginAdminCookies(browser));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/admin/responden');
      await searchByName(page, 'Uji');
      await expect(page.getByRole('cell', { name: NAMES[0] })).toBeVisible();

      const rowOf = (nama) => page.getByRole('row').filter({ hasText: nama });
      await rowOf(NAMES[0]).getByRole('checkbox').check();
      await rowOf(NAMES[1]).getByRole('checkbox').check();
      await expect(page.getByTestId('selection-bar')).toContainText('2 dipilih');
      await assertNoHorizontalScroll(page, vp.width);

      await page.getByRole('button', { name: 'Hapus terpilih' }).click();
      const dialog = page.getByRole('alertdialog');
      await expect(dialog).toContainText('Hapus 2 responden?');
      await expectNoContrastViolations(page);
      const submit = dialog.getByRole('button', { name: 'Hapus permanen' });
      await expect(submit).toBeDisabled();

      await dialog.getByLabel(/Ketik/).fill('HAPUS');
      await dialog.getByLabel('Password admin').fill('password-salah');
      await expect(submit).toBeEnabled();
      await submit.click();
      await expect(dialog.getByRole('alert')).toContainText('Password admin salah');
      expect(await exists(people[0].id)).toBe(true);

      await dialog.getByLabel('Password admin').fill(adminCredentials().password);
      await submit.click();
      await expect(dialog).toBeHidden();
      await expect(page.getByRole('cell', { name: NAMES[0] })).toHaveCount(0);
      await expect(page.getByRole('cell', { name: NAMES[1] })).toHaveCount(0);
      await expect(page.getByRole('cell', { name: NAMES[2] })).toBeVisible();
      expect(await exists(people[0].id)).toBe(false);
      expect(await exists(people[1].id)).toBe(false);
      expect(await exists(people[2].id)).toBe(true);
    });
  }

  test('pilih semua di halaman dan hapus dari halaman detail', async ({ browser, page }) => {
    await page.context().addCookies(await loginAdminCookies(browser));
    await page.goto('/admin/responden');
    await searchByName(page, 'Uji');
    await expect(page.getByRole('cell', { name: NAMES[0] })).toBeVisible();
    await page.getByRole('checkbox', { name: 'Pilih semua responden di halaman ini' }).check();
    await expect(page.getByTestId('selection-bar')).toContainText('3 dipilih');
    await page.getByRole('button', { name: 'Batal pilih' }).click();
    await expect(page.getByTestId('selection-bar')).toHaveCount(0);

    await page.goto(`/admin/responden/${people[2].id}`);
    await page.getByRole('button', { name: 'Hapus responden ini' }).click();
    const dialog = page.getByRole('alertdialog');
    await dialog.getByLabel(/Ketik/).fill('HAPUS');
    await dialog.getByLabel('Password admin').fill(adminCredentials().password);
    await dialog.getByRole('button', { name: 'Hapus permanen' }).click();
    await expect(page).toHaveURL(/\/admin\/responden$/);
    expect(await exists(people[2].id)).toBe(false);
    expect(await exists(people[0].id)).toBe(true);
  });
});
