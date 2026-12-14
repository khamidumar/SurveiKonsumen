import { realtimeBus } from '../lib/realtime-bus.js';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Segmen pertama di bawah /admin → topik. Segmen lain (auth) tidak mengubah data tampilan. */
const ADMIN_TOPICS = {
  products: 'products',
  questions: 'questions',
  settings: 'settings',
  admins: 'admins',
  respondents: 'respondents',
  danger: 'respondents',
  preview: 'respondents',
};

/** Topik yang berubah oleh sebuah request (path relatif terhadap /api), atau null. */
export function topicForRequest(method, path) {
  if (!MUTATING.has(method)) return null;
  const [first, second] = path.split('/').filter(Boolean);
  if (first === 'admin') return ADMIN_TOPICS[second] ?? null;
  return 'respondents';
}

/** Satu titik sinyal: setiap mutasi yang berhasil (2xx) diumumkan setelah respons terkirim. */
export function publishChanges(req, res, next) {
  const topic = topicForRequest(req.method, req.path);
  if (topic) {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) realtimeBus.publish(topic);
    });
  }
  next();
}
