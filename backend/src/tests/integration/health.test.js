import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../../app.js';

describe('GET /api/health', () => {
  it('mengembalikan status ok jika database dapat dihubungi', async () => {
    const res = await request(createApp()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('path /api yang tidak dikenal mengembalikan 404 JSON', async () => {
    const res = await request(createApp()).get('/api/tidak-ada');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
