import { expect } from '@playwright/test';

import { withTestDb } from './db.js';
import { E2E_BASE_URL } from './e2e-env.js';

let ipCounter = 10;
export function uniqueIp() {
  ipCounter += 1;
  return `203.0.113.${ipCounter % 250}`;
}

/** Daftarkan responden lewat API; kembalikan { id, resumeCode, cookies }. */
export async function registerViaApi(browser, person) {
  const context = await browser.newContext({ baseURL: E2E_BASE_URL });
  const res = await context.request.post('/api/respondents', {
    data: {
      tanggalLahir: '1996-06-06',
      gender: 'PEREMPUAN',
      pendapatan: '3_5JT',
      paylater: 'SESEKALI',
      ...person,
    },
    headers: { origin: E2E_BASE_URL, 'x-forwarded-for': uniqueIp() },
  });
  expect(res.ok(), `registrasi gagal: ${res.status()}`).toBeTruthy();
  const body = await res.json();
  const cookies = (await context.cookies()).map(({ name, value, domain, path }) => ({
    name,
    value,
    domain,
    path,
  }));
  await context.close();
  return { id: body.respondent.id, resumeCode: body.resumeCode, cookies };
}

export async function setRespondentStatus(id, status) {
  await withTestDb((db) =>
    db.query('UPDATE respondents SET status = $2 WHERE id = $1', [id, status]),
  );
}

export async function deleteRespondent(id) {
  if (!id) return;
  await withTestDb((db) => db.query('DELETE FROM respondents WHERE id = $1', [id]));
}

export async function setSurveyOpen(open) {
  await withTestDb((db) => db.query('UPDATE settings SET survey_open = $1 WHERE id = 1', [open]));
}

export async function assertNoHorizontalScroll(page, viewportWidth) {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth, `scrollWidth=${scrollWidth} > viewport=${viewportWidth}`).toBeLessThanOrEqual(
    viewportWidth,
  );
}

export const GENDER_FIELD_LABEL = 'Jenis kelamin';
export const INCOME_LABEL = 'Pendapatan / uang saku per bulan';
export const PAYLATER_LABEL_TEXT = /Apakah Anda pernah menggunakan layanan PayLater/;

/** Isi form data diri (v1.18: termasuk jenis kelamin) lewat UI (dropdown native: pilih berdasarkan teks opsi). */
export async function fillRegistration(
  page,
  {
    nama,
    tanggalLahir = '1997-03-15',
    gender = 'Laki-laki',
    pendapatan = 'Rp3 juta - Rp4,9 juta',
    paylater = 'Ya, tetapi hanya sesekali menggunakannya.',
  },
) {
  await page.getByLabel('Nama lengkap').fill(nama);
  await page.getByLabel('Tanggal lahir').fill(tanggalLahir);
  await page.getByLabel(GENDER_FIELD_LABEL).selectOption({ label: gender });
  await page.getByLabel(INCOME_LABEL).selectOption({ label: pendapatan });
  await page.getByLabel(PAYLATER_LABEL_TEXT).selectOption({ label: paylater });
}
