import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { expectNoContrastViolations, VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  registerViaApi,
  setRespondentStatus,
} from './helpers/respondent.js';

/** Butir skala variabel V14 dan V15 (Pemburu harga): dijawab tinggi → tipe H. */
const HUNTER_ITEMS = ['V14_2', 'V14_3', 'V15_1', 'V15_3'];
const created = { hunter: null, empty: null };

test.describe('Admin: profil kecenderungan belanja', () => {
  test.beforeAll(async ({ browser }) => {
    await withTestDb((db) => db.query('UPDATE settings SET survey_open = true WHERE id = 1'));
    created.hunter = await registerViaApi(browser, { nama: 'Hana Profiluji', gender: 'PEREMPUAN' });
    created.empty = await registerViaApi(browser, { nama: 'Edo Profiluji', gender: 'LAKI_LAKI' });
    await setRespondentStatus(created.hunter.id, 'COMPLETED');
    await withTestDb(async (db) => {
      await db.query(
        `UPDATE respondents
            SET started_at = now() - interval '12 minutes', finished_at = now()
          WHERE id = $1`,
        [created.hunter.id],
      );
      for (const code of HUNTER_ITEMS) {
        await db.query(
          `INSERT INTO answers (respondent_id, question_id, value, question_text_snap)
           SELECT $1, id, 6, text FROM questions WHERE code = $2 AND is_current`,
          [created.hunter.id, code],
        );
      }
    });
  });

  test.afterAll(async () => {
    await deleteRespondent(created.hunter?.id);
    await deleteRespondent(created.empty?.id);
  });

  for (const vp of VIEWPORTS) {
    test(`detail responden: kartu profil dan keadaan kosong @ ${vp.name}`, async ({
      browser,
      page,
    }) => {
      await page.context().addCookies(await loginAdminCookies(browser));
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await page.goto(`/admin/responden/${created.hunter.id}`);
      const card = page.getByTestId('respondent-profile');
      await expect(card).toBeVisible();
      await expect(page.getByTestId('profile-type')).toHaveText('Pemburu harga');
      // Arti tipe tampil di bawah namanya; teks kecil di bawah batangnya tidak diulang.
      await expect(card.getByTestId('profile-description')).toContainText(
        'Harga jadi pertimbangan utama.',
      );
      await expect(card.getByText('Dasar penilaian:')).toBeVisible();
      await expect(card.getByText('Membandingkan harga lintas toko')).toHaveCount(0);
      await expect(card.getByText('Skor kecenderungan (0-100)')).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);

      await page.goto(`/admin/responden/${created.empty.id}`);
      await expect(page.getByTestId('profile-empty')).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
    });

    test(`dashboard: panel, pengelompokan, filter, kosong @ ${vp.name}`, async ({
      browser,
      page,
    }) => {
      await page.context().addCookies(await loginAdminCookies(browser));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/admin');

      const panel = page.getByTestId('profile-panel');
      await expect(panel).toBeVisible();
      await expect(panel.getByTestId('profile-total')).toContainText('responden dihitung');
      await expect(panel.getByText('Sebaran tipe pembeli').first()).toBeVisible();
      const dist = panel.getByRole('list', { name: /^Sebaran tipe pembeli:/ });
      await expect(dist.getByText('Pemburu harga')).toBeVisible();
      await expect(dist.getByText('100%')).toBeVisible();

      // Sorotan terhubung: menunjuk satu irisan donut mengganti angka tengah dengan tipe itu.
      const center = panel.locator('.donut-center');
      await expect(center).toContainText('responden');
      const seg = panel.locator('.donut-seg').first();
      await seg.dispatchEvent('mouseenter');
      await expect(center).toContainText('Pemburu harga');
      await expect(center).toContainText('100%');
      await seg.dispatchEvent('mouseleave');
      await expect(center).not.toContainText('Pemburu harga');

      const groups = panel.getByTestId('profile-groups');
      await expect(groups.getByRole('row', { name: /Perempuan/ })).toBeVisible();
      await panel.getByTestId('profile-groupby').selectOption('usia');
      await expect(groups.getByRole('rowheader', { name: /^30-39/ })).toBeVisible();
      await panel.getByTestId('profile-groupby').selectOption('none');
      await expect(groups).toHaveCount(0);

      await panel.locator('select').first().selectOption('LAKI_LAKI');
      await expect(panel.getByTestId('profile-empty')).toBeVisible();
      await panel.getByRole('button', { name: 'Hapus filter' }).click();
      await expect(panel.getByTestId('profile-total')).toBeVisible();

      await assertNoHorizontalScroll(page, vp.width);
      await expectNoContrastViolations(page);
    });
  }
});
