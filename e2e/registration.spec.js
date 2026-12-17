import { expect, test } from '@playwright/test';

import { VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import {
  assertNoHorizontalScroll,
  deleteRespondent,
  fillRegistration,
  GENDER_FIELD_LABEL,
  INCOME_LABEL,
  PAYLATER_LABEL_TEXT,
  registerViaApi,
  setRespondentStatus,
  setSurveyOpen,
} from './helpers/respondent.js';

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
    }) => {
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
      // Karcis "Data diri lengkap" tampil, lalu sobek sendiri ke Petunjuk tanpa diklik.
      const ticket = page.getByTestId('ticket-transition');
      await expect(ticket).toBeVisible();
      await assertNoHorizontalScroll(page, vp.width);
      await expect(page).toHaveURL(/\/petunjuk$/);
      await expect(ticket).toHaveCount(0);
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
      expect(await page.evaluate(() => localStorage.getItem('survei.registrationDraft.v2'))).toBe(
        null,
      );

      await page.getByRole('button', { name: 'Lanjut ke survei' }).click();
      await expect(page).toHaveURL(/\/survei$/);
      await expect(page.getByRole('heading', { name: /^Halo, /, level: 1 })).toBeVisible();
      await expect(page.locator('header')).not.toContainText(/kode/i);
      await assertNoHorizontalScroll(page, vp.width);
    });
  }

  for (const vp of VIEWPORTS) {
    test(`buka link lagi di browser yang sama langsung melanjutkan @ ${vp.name}`, async ({
      browser,
      page,
    }) => {
      const r = await registerViaApi(browser, { nama: 'Uji Daftar Kembali' });
      try {
        await page.context().addCookies(r.cookies);
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/');
        await expect(page).toHaveURL(/\/survei$/);
        await page.goto('/mulai');
        await expect(page).toHaveURL(/\/survei$/);

        await setRespondentStatus(r.id, 'SHOPPING');
        await page.goto('/');
        await expect(page).toHaveURL(/\/belanja$/);

        // Sudah selesai: beranda biasa.
        await setRespondentStatus(r.id, 'COMPLETED');
        await page.goto('/');
        await expect(page.getByRole('link', { name: 'Mulai isi survei' })).toBeVisible();
        await expect(page.getByText(/dengan kode/i)).toHaveCount(0);
      } finally {
        await deleteRespondent(r.id);
      }
    });
  }

  test('diam lebih dari 12 jam: mulai dari awal lagi', async ({ browser, page }) => {
    const r = await registerViaApi(browser, { nama: 'Uji Daftar Kedaluwarsa' });
    try {
      await withTestDb((db) =>
        db.query(
          `UPDATE respondents SET last_active_at = now() - interval '13 hours' WHERE id = $1`,
          [r.id],
        ),
      );
      await page.context().addCookies(r.cookies);
      await page.goto('/');
      await expect(page.getByRole('link', { name: 'Mulai isi survei' })).toBeVisible();
      await expect(page).toHaveURL(/\/$/);
      await page.goto('/survei');
      await expect(page).toHaveURL(/\/$/);
    } finally {
      await deleteRespondent(r.id);
    }
  });

  test('karcis bisa dilewati dengan Escape; link lama /lanjutkan ke beranda', async ({ page }) => {
    await page.goto('/lanjutkan');
    await expect(page).toHaveURL(/\/$/);

    await page.goto('/mulai');
    await fillRegistration(page, { nama: 'Uji Daftar Lewati' });
    await page.getByRole('button', { name: /Simpan dan lanjut/ }).click();
    await expect(page.getByTestId('ticket-transition')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('ticket-transition')).toHaveCount(0);
    await expect(page).toHaveURL(/\/petunjuk$/);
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
    await expect(page.getByRole('link', { name: /kode/i })).toHaveCount(0);
  });
});
