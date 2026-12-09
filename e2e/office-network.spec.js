import { expect, test } from '@playwright/test';

import { VIEWPORTS } from './helpers/axe.js';
import { withTestDb } from './helpers/db.js';
import { E2E_BASE_URL } from './helpers/e2e-env.js';
import { assertNoHorizontalScroll, fillRegistration, setSurveyOpen } from './helpers/respondent.js';

// Semua browser di tes ini keluar lewat satu "IP kantor" yang sama (NAT), seperti di lapangan.
const OFFICE_IP = '198.18.0.77';
const NAME_PREFIX = 'Uji Kantor';

async function cleanup() {
  await withTestDb((db) =>
    db.query(`DELETE FROM respondents WHERE nama LIKE $1 || '%'`, [NAME_PREFIX]),
  );
}

async function officeRespondents() {
  return withTestDb(async (db) => {
    const { rows } = await db.query(
      `SELECT nama, dup_flag, device_hash FROM respondents WHERE nama LIKE $1 || '%' ORDER BY nama`,
      [NAME_PREFIX],
    );
    return rows;
  });
}

test.describe('Jaringan kantor: banyak responden, satu IP', () => {
  test.beforeAll(async () => {
    await setSurveyOpen(true);
    await cleanup();
  });
  test.afterAll(cleanup);

  for (const vp of VIEWPORTS) {
    test(`dua rekan satu IP mendaftar lewat UI tanpa saling memblokir @ ${vp.name}`, async ({
      browser,
    }) => {
      const names = [`${NAME_PREFIX} Satu ${vp.name === '360' ? 'Ponsel' : 'Desktop'}`];
      names.push(names[0].replace('Satu', 'Dua'));
      for (const nama of names) {
        const context = await browser.newContext({
          baseURL: E2E_BASE_URL,
          viewport: { width: vp.width, height: vp.height },
          extraHTTPHeaders: { 'x-forwarded-for': OFFICE_IP },
        });
        const page = await context.newPage();
        await page.goto('/mulai');
        await fillRegistration(page, { nama });
        await assertNoHorizontalScroll(page, vp.width);
        await page.getByRole('button', { name: /Simpan dan lanjut/ }).click();
        await expect(page.getByText('Data tersimpan')).toBeVisible();
        const device = (await context.cookies()).find((c) => c.name === 'sv_device');
        expect(device?.value).toMatch(/^[a-f0-9]{32}$/);
        expect(device?.httpOnly).toBe(true);
        await context.close();
      }
      const rows = (await officeRespondents()).filter((r) => names.includes(r.nama));
      expect(rows).toHaveLength(2);
      expect(rows.map((r) => r.dup_flag)).toEqual([false, false]);
      expect(rows[0].device_hash).not.toBe(rows[1].device_hash);
    });
  }

  test('15 perangkat dari IP yang sama dalam semenit semuanya diterima (dulu ke-11 ditolak)', async ({
    browser,
  }) => {
    for (let i = 0; i < 15; i += 1) {
      const context = await browser.newContext({ baseURL: E2E_BASE_URL });
      const res = await context.request.post('/api/respondents', {
        data: {
          nama: `${NAME_PREFIX} Massal ${String.fromCharCode(65 + i)}`,
          tanggalLahir: '1990-01-01',
          gender: 'LAKI_LAKI',
          pendapatan: '5_7JT',
          paylater: 'BELUM_TERTARIK',
        },
        headers: { origin: E2E_BASE_URL, 'x-forwarded-for': OFFICE_IP },
      });
      expect(res.status(), `perangkat ke-${i + 1}`).toBe(201);
      await context.close();
    }
  });

  test('perangkat yang sama mendaftar dua kali tertandai duplikat', async ({ browser }) => {
    const context = await browser.newContext({ baseURL: E2E_BASE_URL });
    for (const suffix of ['Ulang A', 'Ulang B']) {
      const res = await context.request.post('/api/respondents', {
        data: {
          nama: `${NAME_PREFIX} ${suffix}`,
          tanggalLahir: '1990-01-01',
          gender: 'PEREMPUAN',
          pendapatan: '1_3JT',
          paylater: 'SESEKALI',
        },
        headers: { origin: E2E_BASE_URL, 'x-forwarded-for': OFFICE_IP },
      });
      expect(res.status()).toBe(201);
    }
    await context.close();
    const rows = (await officeRespondents()).filter((r) => r.nama.includes('Ulang'));
    expect(rows.map((r) => r.dup_flag)).toEqual([true, true]);
  });
});

test('berkas build ber-hash di-cache setahun; index.html selalu dicek ulang', async ({
  request,
}) => {
  const page = await request.get('/');
  expect(page.headers()['cache-control']).toBe('no-cache');
  const html = await page.text();
  const asset = /\/assets\/[^"']+\.js/.exec(html)?.[0];
  expect(asset, 'index.html harus memuat skrip dari /assets').toBeTruthy();
  const res = await request.get(asset);
  expect(res.status()).toBe(200);
  expect(res.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
  expect((await request.get('/assets/tidak-ada.js')).status()).toBe(404);
});
