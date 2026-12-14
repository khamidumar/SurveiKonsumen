import { expect, test } from '@playwright/test';

import { loginAdminCookies } from './helpers/admin-session.js';
import { goToLastQuestionPage } from './helpers/admin-questions.js';
import { withTestDb } from './helpers/db.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  registerViaApi,
  setSurveyOpen,
} from './helpers/respondent.js';

/** PNG 4×3 valid (lolos magic bytes + sharp). */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEElEQVQImWM4UaEBRww4OQBQxhDhRtmi7QAAAABJRU5ErkJggg==',
  'base64',
);
const CODE = 'EQIMG';
const ALT = 'Foto rak toko dengan label diskon';

async function cleanup() {
  await withTestDb(async (db) => {
    await db.query(
      `DELETE FROM answers WHERE question_id IN (SELECT id FROM questions WHERE code = $1)`,
      [CODE],
    );
    await db.query('DELETE FROM questions WHERE code = $1', [CODE]);
  });
}

/** Soal uji di urutan terakhir (61); tes responden memindahkannya ke halaman pertama. */
async function seedQuestion() {
  await cleanup();
  await withTestDb((db) =>
    db.query(
      `INSERT INTO questions (code, version, is_current, text, sort_order, labels, is_active)
       VALUES ($1, 1, true, 'Perhatikan gambar. Seberapa menarik tampilan rak ini?', 61, $2::jsonb, true)`,
      [CODE, JSON.stringify({ 1: 'Sangat tidak menarik', 6: 'Sangat menarik' })],
    ),
  );
}

const imageUrl = async () =>
  withTestDb(async (db) => {
    const { rows } = await db.query(
      'SELECT image_url, image_alt FROM questions WHERE code = $1 AND is_current',
      [CODE],
    );
    return rows[0];
  });

const VIEWPORTS = [
  { width: 360, height: 740 },
  { width: 1280, height: 800 },
];

test.describe('Gambar soal (PRD v1.10)', () => {
  test.beforeAll(seedQuestion);
  test.afterAll(cleanup);

  test.describe('admin', () => {
    test.beforeEach(async ({ browser, context }) => {
      await context.addCookies(await loginAdminCookies(browser));
      // Setiap tes mulai dari soal tanpa gambar (tes massal sebelumnya memasang gambar).
      await withTestDb((db) =>
        db.query('UPDATE questions SET image_url = NULL, image_alt = NULL WHERE code = $1', [CODE]),
      );
    });

    for (const vp of VIEWPORTS) {
      test(`unggah, beri teks alternatif, lepas gambar @ ${vp.width}`, async ({ page }) => {
        await page.setViewportSize(vp);
        await page.goto('/admin/soal');
        await goToLastQuestionPage(page);
        await page.getByRole('button', { name: `Edit ${CODE}` }).click();
        await expect(page.getByText('Teks alternatif gambar')).toHaveCount(0);

        await page.getByLabel(/Unggah gambar/).setInputFiles({
          name: 'rak.png',
          mimeType: 'image/png',
          buffer: PNG,
        });
        await expect(page.getByText('Gambar soal diperbarui.')).toBeVisible();
        await expect(page.getByRole('img', { name: 'Gambar soal saat ini' })).toBeVisible();
        await page.getByLabel('Teks alternatif gambar').fill(ALT);
        await assertNoHorizontalScroll(page, vp.width);
        await page.getByRole('button', { name: 'Simpan' }).click();
        await expect(page.getByText('Soal berhasil disimpan.')).toBeVisible();
        const row = page.locator('li', { hasText: CODE });
        await expect(row.getByText('Bergambar')).toBeVisible();
        expect(await imageUrl()).toEqual({
          image_url: expect.stringMatching(/^\/uploads\/[a-f0-9]+\.webp$/),
          image_alt: ALT,
        });

        await page.getByRole('button', { name: `Edit ${CODE}` }).click();
        await page.getByRole('button', { name: 'Lepas gambar' }).click();
        await expect(page.getByText('Gambar soal diperbarui.')).toBeVisible();
        await expect(page.getByRole('img', { name: 'Gambar soal saat ini' })).toHaveCount(0);
        await page.getByRole('button', { name: 'Batal' }).click();
        await expect(row.getByText('Bergambar')).toHaveCount(0);
      });

      test(`unggah massal berdasarkan kode soal @ ${vp.width}`, async ({ page }) => {
        await page.setViewportSize(vp);
        await page.goto('/admin/soal/gambar-massal');
        await expect(
          page.getByRole('heading', { name: 'Unggah Gambar Soal Massal' }),
        ).toBeVisible();
        await page.getByLabel(/Pilih gambar/).setInputFiles([
          { name: 'eqimg.png', mimeType: 'image/png', buffer: PNG },
          { name: 'TIDAKADA.png', mimeType: 'image/png', buffer: PNG },
        ]);
        await page.getByRole('button', { name: 'Unggah & Pratinjau' }).click();
        await expect(page.getByRole('heading', { name: 'Cocok (1)' })).toBeVisible();
        await expect(
          page.getByRole('heading', { name: /Kode soal tidak ditemukan \(1\)/ }),
        ).toBeVisible();
        await assertNoHorizontalScroll(page, vp.width);
        await page.getByRole('checkbox', { name: /Timpa gambar/ }).check();
        await page.getByRole('button', { name: 'Konfirmasi & Simpan Gambar' }).click();
        await expect(page.getByText(/Berhasil\. Disimpan: 1/)).toBeVisible();
        expect((await imageUrl()).image_url).toMatch(/^\/uploads\//);
      });
    }
  });

  test.describe('responden', () => {
    let respondent;
    test.beforeAll(async ({ browser }) => {
      await setSurveyOpen(true);
      // Pasang gambar lewat API admin agar tes ini tidak bergantung pada tes admin di atas.
      const admin = await browser.newContext({ baseURL: E2E_BASE_URL });
      await admin.addCookies(await loginAdminCookies(browser));
      const { rows } = await withTestDb((db) =>
        db.query('SELECT id FROM questions WHERE code = $1 AND is_current', [CODE]),
      );
      const res = await admin.request.post(`/api/admin/questions/${rows[0].id}/image`, {
        headers: { origin: E2E_BASE_URL },
        multipart: { file: { name: 'rak.png', mimeType: 'image/png', buffer: PNG } },
      });
      expect(res.ok(), `unggah gambar gagal: ${res.status()}`).toBeTruthy();
      await admin.close();
      await withTestDb((db) =>
        // Urutan 0 tanpa bagian = tampil sendirian di halaman pertama survei.
        db.query(
          'UPDATE questions SET image_alt = $2, sort_order = 0 WHERE code = $1 AND is_current',
          [CODE, ALT],
        ),
      );
    });
    test.afterEach(async () => {
      await deleteRespondent(respondent?.id);
    });

    for (const vp of VIEWPORTS) {
      test(`gambar tampil utuh, lazy, ber-alt, tanpa geser samping @ ${vp.width}`, async ({
        browser,
        context,
        page,
      }) => {
        respondent = await registerViaApi(browser, { nama: 'Gita Gambar Uji' });
        await context.addCookies(respondent.cookies);
        await page.setViewportSize(vp);
        await page.goto('/survei');

        const img = page.getByRole('img', { name: ALT });
        await expect(img).toBeVisible();
        await expect(img).toHaveAttribute('loading', 'lazy');
        await expect
          .poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0))
          .toBe(true);
        const box = await img.boundingBox();
        expect(box.width).toBeLessThanOrEqual(vp.width);
        // Rasio bingkai 4:3 dikunci (tidak bergantung pada ukuran file).
        expect(Math.round((box.width / box.height) * 3)).toBe(4);
        await assertNoHorizontalScroll(page, vp.width);
        await expect(page.getByRole('radiogroup')).toBeVisible();
      });
    }
  });
});
