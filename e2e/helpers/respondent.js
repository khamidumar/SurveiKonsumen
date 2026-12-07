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
    data: { tanggalLahir: '1996-06-06', gender: 'LAKI_LAKI', ...person },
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
