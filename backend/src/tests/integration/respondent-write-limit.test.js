import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { RESPONDENT_WRITE_MESSAGE } from '../../middleware/rate-limit.js';
import { api, ORIGIN, resetLimits } from '../helpers/app.js';
import { clearRespondents, q } from '../helpers/db.js';
import { resetQuestionsToSeed } from '../helpers/questions.js';
import { registerRespondent } from '../helpers/respondent.js';
import { restoreShopFixtures, shopper, useShopFixtures } from '../helpers/shop.js';

const QUOTA = 300;

/** Kirim `n` permintaan dalam gelombang kecil (berurutan per gelombang agar DB tidak antre). */
async function burst(n, send) {
  const statuses = [];
  for (let i = 0; i < n; i += 25) {
    const wave = Array.from({ length: Math.min(25, n - i) }, (_, k) => send(i + k));
    statuses.push(...(await Promise.all(wave)).map((r) => r.status));
  }
  return statuses;
}

beforeAll(async () => {
  await resetQuestionsToSeed();
  await useShopFixtures();
});
afterAll(async () => {
  await restoreShopFixtures();
  await resetQuestionsToSeed();
});
beforeEach(async () => {
  resetLimits();
  await clearRespondents();
  await q('UPDATE settings SET survey_open = true, randomize_question_order = false WHERE id = 1');
});

describe('Rate limit tulis per sesi responden (R11, PRD §13.1)', () => {
  it('autosave: 300/menit per responden; responden lain di IP sama tidak terdampak', async () => {
    const a = await registerRespondent();
    const b = await registerRespondent();
    const { body } = await api().get('/api/survey/questions').set('Cookie', a.cookie);
    const put = (cookie, i) =>
      api()
        .put(`/api/survey/answers/${body.questions[i % body.questions.length].id}`)
        .set('Cookie', cookie)
        .set('Origin', ORIGIN())
        .send({ value: (i % 6) + 1 });

    const statuses = await burst(QUOTA, (i) => put(a.cookie, i));
    expect(statuses.every((s) => s === 200)).toBe(true);

    const limited = await put(a.cookie, 0);
    expect(limited.status).toBe(429);
    expect(limited.body.error).toMatchObject({
      code: 'RATE_LIMITED',
      message: RESPONDENT_WRITE_MESSAGE,
    });
    const submit = await api()
      .post('/api/survey/submit')
      .set('Cookie', a.cookie)
      .set('Origin', ORIGIN());
    expect(submit.status).toBe(429);
    expect((await put(b.cookie, 0)).status).toBe(200);
  });

  it('keranjang & checkout memakai kuota yang sama', async () => {
    const s = await shopper();
    const { body } = await s.get('/api/shop/catalog');
    const productId = body.products[0].id;
    const statuses = await burst(QUOTA, (i) =>
      s.put(`/api/shop/cart/items/${productId}`, { qty: i % 2 }),
    );
    expect(statuses.every((st) => st === 200)).toBe(true);
    expect((await s.put(`/api/shop/cart/items/${productId}`, { qty: 1 })).status).toBe(429);
    expect((await s.post('/api/shop/checkout')).status).toBe(429);
  });
});
