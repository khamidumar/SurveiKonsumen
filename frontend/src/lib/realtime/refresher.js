/**
 * Topik sinyal → query admin yang diambil ulang. `admin-settings` sengaja tidak ada:
 * form Pengaturan diisi dari query itu dan isian yang belum disimpan tidak boleh tertimpa.
 */
const QUERY_KEYS = {
  respondents: [
    'admin-stats',
    'admin-stats-profile',
    'admin-respondents',
    'admin-respondent',
    'admin-preview-respondents',
    'admin-questions',
  ],
  products: ['admin-products'],
  questions: ['admin-questions', 'admin-stats'],
  settings: ['admin-stats'],
  admins: ['admin-users'],
};

/** Terapkan sinyal ke cache query; saat tab tersembunyi ditunda sampai dibuka lagi. */
export function createRefresher(queryClient, doc = document) {
  const pending = new Set();

  function flush() {
    if (doc.hidden) return;
    for (const key of pending) queryClient.invalidateQueries({ queryKey: [key] });
    pending.clear();
  }

  doc.addEventListener('visibilitychange', flush);
  return {
    push(topics) {
      for (const topic of topics) QUERY_KEYS[topic].forEach((key) => pending.add(key));
      flush();
    },
    dispose() {
      doc.removeEventListener('visibilitychange', flush);
      pending.clear();
    },
  };
}
