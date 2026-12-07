import cookieParser from 'cookie-parser';
import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';

import { requireRespondent } from '../../middleware/require-respondent.js';
import { api, resetLimits } from '../helpers/app.js';
import { clearRespondents, q } from '../helpers/db.js';
import { registerRespondent } from '../helpers/respondent.js';

const STATUSES = ['REGISTERED', 'SURVEYING', 'SHOPPING', 'COMPLETED'];
const NEXT = {
  REGISTERED: '/survei',
  SURVEYING: '/survei',
  SHOPPING: '/belanja',
  COMPLETED: '/selesai',
};

function guardedApp(allowed) {
  const app = express();
  app.use(cookieParser());
  app.get('/x', requireRespondent(allowed), (req, res) =>
    res.json({ status: req.respondent.status }),
  );
  return app;
}

beforeEach(async () => {
  resetLimits();
  await clearRespondents();
  await q('UPDATE settings SET survey_open = true WHERE id = 1');
});

describe('GET /api/me', () => {
  it('tanpa sesi -> 401 UNAUTHORIZED', async () => {
    const res = await api().get('/api/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('token palsu -> 401', async () => {
    expect((await api().get('/api/me').set('Cookie', 'rid=palsu')).status).toBe(401);
  });

  it('sesi valid -> profil, status, nextRoute, progres; no-store', async () => {
    const { cookie } = await registerRespondent({ nama: 'Guard Me', gender: 'PEREMPUAN' });
    const res = await api().get('/api/me').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.respondent).toMatchObject({ nama: 'Guard Me', status: 'SURVEYING' });
    expect(res.body.nextRoute).toBe('/survei');
    expect(res.body.resumeCode).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(res.body.isPreview).toBe(false);
    const { rows } = await q('SELECT count(*)::int AS n FROM questions WHERE is_active = true');
    expect(res.body.progress).toEqual({ answeredCount: 0, totalQuestions: rows[0].n });
  });
});

describe('GET /api/status', () => {
  it('publik: mengikuti setting surveyOpen', async () => {
    expect((await api().get('/api/status')).body).toEqual({ surveyOpen: true, preview: false });
    await q('UPDATE settings SET survey_open = false WHERE id = 1');
    expect((await api().get('/api/status')).body.surveyOpen).toBe(false);
  });
});

describe('requireRespondent(status)', () => {
  it('setiap status hanya lolos pada tahap yang sesuai; selain itu 403 + nextRoute', async () => {
    const { cookie, body } = await registerRespondent({ nama: 'Guard Matrix' });
    for (const status of STATUSES) {
      await q('UPDATE respondents SET status = $2 WHERE id = $1', [body.respondent.id, status]);
      for (const allowed of [['SURVEYING', 'REGISTERED'], ['SHOPPING'], ['COMPLETED']]) {
        const res = await request(guardedApp(allowed)).get('/x').set('Cookie', cookie);
        if (allowed.includes(status)) {
          expect(res.status).toBe(200);
        } else {
          expect(res.status).toBe(403);
          expect(res.body.error.code).toBe('FORBIDDEN_STAGE');
          expect(res.body.error.details).toEqual({ status, nextRoute: NEXT[status] });
        }
      }
    }
  });
});
