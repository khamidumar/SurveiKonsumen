import { describe, expect, it } from 'vitest';

import { topicForRequest } from '../../middleware/publish-changes.js';

describe('topicForRequest (path relatif terhadap /api)', () => {
  it.each([
    ['POST', '/respondents', 'respondents'],
    ['PUT', '/survey/answers/abc', 'respondents'],
    ['POST', '/shop/checkout', 'respondents'],
    ['POST', '/events', 'respondents'],
    ['PUT', '/admin/products/1', 'products'],
    ['POST', '/admin/products/import/commit', 'products'],
    ['DELETE', '/admin/questions/1', 'questions'],
    ['PUT', '/admin/settings', 'settings'],
    ['POST', '/admin/admins', 'admins'],
    ['POST', '/admin/respondents/delete', 'respondents'],
    ['POST', '/admin/danger/purge-respondents', 'respondents'],
    ['POST', '/admin/preview/purge', 'respondents'],
  ])('%s %s → %s', (method, path, topic) => {
    expect(topicForRequest(method, path)).toBe(topic);
  });

  it.each([
    ['GET', '/admin/products'],
    ['GET', '/shop/catalog'],
    ['POST', '/admin/auth/login'],
    ['POST', '/admin/auth/logout'],
  ])('%s %s tidak memicu sinyal', (method, path) => {
    expect(topicForRequest(method, path)).toBeNull();
  });
});
