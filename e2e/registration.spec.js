import { expect, test } from '@playwright/test';

import { VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  GENDER_FIELD_LABEL,
  INCOME_LABEL,
  PAYLATER_LABEL_TEXT,
  registerViaApi,
  setRespondentStatus,
  setSurveyOpen,
} from './helpers/respondent.js';

const CODE = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/;

test.describe('Registrasi & sesi responden', () => {
  test.beforeEach(async () => {
    await setSurveyOpen(true);
  });

  test.afterAll(async () => {
    await setSurveyOpen(true);
    await withTestDb((db) => db.query(`DELETE FROM respondents WHERE nama LIKE 'Uji Daftar%'`));
  });

  for (const vp of VIEWPORTS) {
    test(`landing → mulai: field kosong, draft saat refresh, daftar @ ${vp.name}`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await page.getByRole('link', { name: 'Mulai' }).click();
      await expect(page).toHaveURL(/\/mulai$/);
      await expect(page.getByRole('heading', { name: 'Data diri' })).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);

      const submit = page.getByRole('button', { name: /Simpan dan lanjut/ });
      await expect(submit).toBeDisabled();

      // Tiga dropdown (jenis kelamin, pendapatan, PayLater) dimulai dari placeholder kosong.
      const gender = page.getByLabel(GENDER_FIELD_LABEL);
      await expect(gender).toHaveValue('');
      await expect(gender.locator('option:not([disabled])')).toHaveCount(2);
      const income = page.getByLabel(INCOME_LABEL);
      const paylater = page.getByLabel(PAYLATER_LABEL_TEXT);
      await expect(income).toHaveValue('');
      await expect(paylater).toHaveValue('');
      await expect(paylater.locator('option:not([disabled])')).toHaveCount(6);

      // Draft (nama + ketiga dropdown) tersimpan dan kembali setelah refresh.
      const nama = `Uji Daftar ${vp.width === 360 ? 'Ponsel' : 'Desktop'}`;
      await page.getByLabel('Nama lengkap').fill(nama);
      await gender.selectOption({ label: 'Perempuan' });
      await income.selectOption({ label: '< Rp1 juta' });
      await paylater.selectOption({ label: 'Belum mengetahui atau memahami layanan PayLater.' });
      await assertNoHorizontalScroll(page, vp.width);
      await page.reload();
      await expect(page.getByLabel('Nama lengkap')).toHaveValue(nama);
      await expect(gender).toHaveValue('PEREMPUAN');
      await expect(income).toHaveValue('LT_1JT');
      await expect(paylater).toHaveValue('TIDAK_TAHU');
      await expect(submit).toBeDisabled(); // tanggal lahir masih kosong

      // Dropdown dapat dipakai dengan keyboard dan targetnya cukup besar untuk jari.
      const box = await paylater.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      await income.focus();
      await page.keyboard.press('ArrowDown');
      await expect(income).toHaveValue('1_3JT');

      // Tanggal di masa depan: tidak dikirim, field ditandai merah dan difokus.
      await page.getByLabel('Tanggal lahir').evaluate((el) => {
        el.removeAttribute('max');
      });
      await page.getByLabel('Tanggal lahir').fill('2999-01-01');
      await expect(submit).toBeEnabled();
      await submit.click();
      const tanggal = page.getByLabel('Tanggal lahir');
      await expect(tanggal).toHaveAttribute('aria-invalid', 'true');
      await expect(tanggal).toHaveClass(/border-destructive/);
      await expect(tanggal).toBeFocused();
      await expect(page.getByText('Tanggal lahir tidak boleh di masa depan.')).toBeVisible();

      await tanggal.fill('1998-04-12');
      await expect(tanggal).toHaveAttribute('aria-invalid', 'false');
      await submit.click();
      await expect(page.getByText('Data tersimpan')).toBeVisible();
      const stored = await withTestDb(async (db) => {
        const { rows } = await db.query(
          'SELECT gender, pendapatan, paylater FROM respondents WHERE nama = $1',
          [nama],
        );
        return rows[0];
      });
      expect(stored).toEqual({
        gender: 'PEREMPUAN',
        pendapatan: '1_3JT',
        paylater: 'TIDAK_TAHU',
      });
      const code = (await page.locator('p.font-mono').textContent()).trim();
      expect(code).toMatch(CODE);

      // Tombol salin: kode masuk ke clipboard dan pengguna diberi tahu.
      await page.getByRole('button', { name: 'Salin kode lanjut' }).click();
      await expect(page.getByText('Kode disalin.')).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code);
      expect(await page.evaluate(() => localStorage.getItem('survei.registrationDraft.v2'))).toBe(
        null,
      );

      await page.getByRole('button', { name: 'Lanjut ke survei' }).click();
      await expect(page).toHaveURL(/\/petunjuk$/);
      await page.getByRole('button', { name: 'Lanjut ke survei' }).click();
      await expect(page).toHaveURL(/\/survei$/);
      await expect(page.getByRole('heading', { name: /^Halo, /, level: 1 })).toBeVisible();
      await expect(page.getByText(code)).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
    });
  }

  test('resume dengan kode lanjut di perangkat lain (kode huruf kecil tanpa tanda hubung)', async ({
    browser,
    page,
  }) => {
    const r = await registerViaApi(browser, { nama: 'Uji Daftar Resume' });
    await setRespondentStatus(r.id, 'SHOPPING');

    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    await page.getByRole('link', { name: 'Lanjutkan dengan kode' }).click();
    await page.getByLabel(/Kode/).fill('ZZZZ9999');
    await page.getByRole('button', { name: /Lanjutkan/ }).click();
    await expect(page.getByRole('alert')).toHaveText(
      'Kode lanjut tidak valid. Periksa kembali kode Anda.',
    );

    await page.getByLabel(/Kode/).fill(r.resumeCode.replace('-', '').toLowerCase());
    await page.getByRole('button', { name: /Lanjutkan/ }).click();
    await expect(page).toHaveURL(/\/belanja$/);
    await expect(page.getByText(r.resumeCode)).toBeVisible();
    await deleteRespondent(r.id);
  });

  test('guard status: tanpa sesi → beranda; status salah → halaman tahapnya; refresh tetap', async ({
    browser,
    page,
  }) => {
    await page.goto('/survei');
    await expect(page).toHaveURL(/\/$/);

    const r = await registerViaApi(browser, { nama: 'Uji Daftar Guard' });
    await page.context().addCookies(r.cookies);
    await page.goto('/belanja');
    await expect(page).toHaveURL(/\/survei$/);
    await page.reload();
    await expect(page).toHaveURL(/\/survei$/);

    await setRespondentStatus(r.id, 'COMPLETED');
    await page.goto('/survei');
    await expect(page).toHaveURL(/\/selesai$/);
    await deleteRespondent(r.id);
  });

  test('survei ditutup: landing menampilkan tombol ditutup, /mulai → /ditutup', async ({
    page,
  }) => {
    await setSurveyOpen(false);
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Survei ditutup' })).toBeVisible();
    await page.goto('/mulai');
    await expect(page).toHaveURL(/\/ditutup$/);
    await expect(page.getByRole('heading', { name: 'Survei sedang ditutup' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Lanjutkan dengan kode' })).toBeVisible();
  });
});
