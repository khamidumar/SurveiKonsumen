import { expect, test } from '@playwright/test';

import { withTestDb } from './helpers/db.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  registerViaApi,
  setRespondentStatus,
} from './helpers/respondent.js';

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 740 },
  { name: 'desktop-1280', width: 1280, height: 800 },
];

async function openAs(browser, respondent, viewport) {
  const context = await browser.newContext({ baseURL: E2E_BASE_URL, viewport });
  await context.addCookies(respondent.cookies);
  return { context, page: await context.newPage() };
}

test.describe('Halaman pengantar: petunjuk pengisian dan simulasi belanja', () => {
  let respondent;

  test.beforeAll(async ({ browser }) => {
    await withTestDb((db) =>
      db.query('UPDATE settings SET survey_open = true, saldo_awal = 750000 WHERE id = 1'),
    );
    respondent = await registerViaApi(browser, { nama: 'Fitri Pengantar Uji' });
  });

  test.afterAll(async () => {
    await deleteRespondent(respondent?.id);
  });

  for (const vp of VIEWPORTS) {
    test(`@ ${vp.width}: petunjuk tampil, tetap setelah refresh, lanjut ke survei`, async ({
      browser,
    }) => {
      await setRespondentStatus(respondent.id, 'SURVEYING');
      const { context, page } = await openAs(browser, respondent, vp);
      await page.goto('/petunjuk');
      await expect(
        page.getByRole('heading', { name: 'Petunjuk pengisian', level: 1 }),
      ).toBeFocused();
      await expect(page.getByText('Pilih angka 1–6 sesuai tingkat persetujuan Anda')).toBeVisible();
      await expect(
        page.getByText(/siaran langsung belanja online \(live shopping\)/),
      ).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);

      const next = page.getByRole('button', { name: 'Lanjut ke survei' });
      expect((await next.boundingBox()).height).toBeGreaterThanOrEqual(44);

      await page.reload();
      await expect(page).toHaveURL(/\/petunjuk$/);
      await next.click();
      await expect(page).toHaveURL(/\/survei$/);
      await context.close();
    });

    test(`@ ${vp.width}: simulasi menampilkan saldo responden dan lanjut ke belanja`, async ({
      browser,
    }) => {
      await setRespondentStatus(respondent.id, 'SHOPPING');
      await withTestDb((db) =>
        db.query('UPDATE respondents SET saldo_awal = 750000 WHERE id = $1', [respondent.id]),
      );
      const { context, page } = await openAs(browser, respondent, vp);
      await page.goto('/simulasi');
      await expect(
        page.getByRole('heading', { name: 'Simulasi Belanja Online', level: 1 }),
      ).toBeFocused();
      await expect(page.getByText('Rp 750.000')).toBeVisible();
      await expect(page.getByText('Rp 500.000')).toHaveCount(0);
      await expect(page.getByText('Tidak ada jawaban benar atau salah.')).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);

      await page.getByRole('button', { name: 'Mulai belanja' }).click();
      await expect(page).toHaveURL(/\/belanja$/);
      await context.close();
    });
  }

  test('guard status: halaman pengantar hanya untuk tahap yang tepat', async ({ browser }) => {
    await setRespondentStatus(respondent.id, 'SURVEYING');
    let { context, page } = await openAs(browser, respondent, VIEWPORTS[0]);
    await page.goto('/simulasi');
    await expect(page).toHaveURL(/\/survei$/);
    await context.close();

    await setRespondentStatus(respondent.id, 'SHOPPING');
    ({ context, page } = await openAs(browser, respondent, VIEWPORTS[0]));
    await page.goto('/petunjuk');
    await expect(page).toHaveURL(/\/belanja$/);
    await context.close();

    const anon = await browser.newContext({ baseURL: E2E_BASE_URL });
    const anonPage = await anon.newPage();
    await anonPage.goto('/petunjuk');
    await expect(anonPage).toHaveURL(/\/$/);
    await anonPage.goto('/simulasi');
    await expect(anonPage).toHaveURL(/\/$/);
    await anon.close();
  });
});
