import { describe, expect, it } from 'vitest';

import { api, ORIGIN } from '../helpers/app.js';

/**
 * Setiap route admin (kecuali login dan lupa/reset password) WAJIB 401 tanpa sesi.
 * Tambahkan route baru ke daftar ini setiap kali endpoint admin bertambah.
 */
export const ADMIN_ROUTES = [
  ['post', '/api/admin/auth/logout'],
  ['post', '/api/admin/auth/change-password'],
  ['get', '/api/admin/auth/session'],
  ['get', '/api/admin/admins'],
  ['post', '/api/admin/admins'],
  ['patch', '/api/admin/admins/:id'],
  ['post', '/api/admin/admins/:id/password'],
  ['get', '/api/admin/settings'],
  ['put', '/api/admin/settings'],
  ['get', '/api/admin/stats'],
  ['get', '/api/admin/stats/shopping'],
  ['get', '/api/admin/stats/profile'],
  ['get', '/api/admin/questions'],
  ['post', '/api/admin/questions'],
  ['post', '/api/admin/questions/reorder'],
  ['put', '/api/admin/questions/:id'],
  ['delete', '/api/admin/questions/:id'],
  ['post', '/api/admin/questions/:id/image'],
  ['delete', '/api/admin/questions/:id/image'],
  ['post', '/api/admin/questions/images/preview'],
  ['post', '/api/admin/questions/images/commit'],
  ['get', '/api/admin/questions/images/file'],
  ['get', '/api/admin/questions/import/template'],
  ['post', '/api/admin/questions/import/preview'],
  ['post', '/api/admin/questions/import/commit'],
  ['get', '/api/admin/products'],
  ['post', '/api/admin/products'],
  ['get', '/api/admin/products/:id'],
  ['put', '/api/admin/products/:id'],
  ['delete', '/api/admin/products/:id'],
  ['post', '/api/admin/products/:id/photo'],
  ['get', '/api/admin/products/import/template'],
  ['post', '/api/admin/products/import/preview'],
  ['post', '/api/admin/products/import/commit'],
  ['post', '/api/admin/products/photos/preview'],
  ['post', '/api/admin/products/photos/commit'],
  ['get', '/api/admin/products/photos/file'],
  ['get', '/api/admin/respondents'],
  ['get', '/api/admin/respondents/:id'],
  ['get', '/api/admin/export'],
  ['get', '/api/admin/export/respondents'],
  ['get', '/api/admin/export/data-summary'],
  ['get', '/api/admin/export/summary'],
  ['get', '/api/admin/export/guide'],
  ['get', '/api/admin/respondents/:id/export'],
  ['post', '/api/admin/danger/purge-respondents'],
  ['post', '/api/admin/respondents/delete'],
  ['post', '/api/admin/respondents/close-unfinished'],
  ['post', '/api/admin/preview/start'],
  ['get', '/api/admin/preview/respondents'],
  ['post', '/api/admin/preview/purge'],
];

const DUMMY_ID = '00000000-0000-4000-8000-000000000000';

describe('401 untuk setiap route admin tanpa sesi', () => {
  it.each(ADMIN_ROUTES)('%s %s', async (method, path) => {
    const res = await api()[method](path.replace(':id', DUMMY_ID)).set('Origin', ORIGIN()).send({});
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
