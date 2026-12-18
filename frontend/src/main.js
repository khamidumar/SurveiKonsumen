import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import './styles/respondent-theme.css';
import './styles/base.css';

import { VueQueryPlugin } from '@tanstack/vue-query';
import { createPinia } from 'pinia';
import { createApp } from 'vue';

import { getSession } from './api/admin/auth.js';
import { setUnauthorizedHandler } from './api/http.js';
import App from './App.vue';
import { queryClient } from './lib/query-client.js';
import { router } from './router/index.js';

// Sesi admin habis di tengah kerja: kembali ke login, lalu ke halaman yang sama setelah masuk.
// Beberapa endpoint admin juga membalas 401 untuk "password salah" (hapus data), jadi 401 saja
// belum berarti sesi hilang: sesi diperiksa ulang ke server dulu.
let checkingSession = false;
setUnauthorizedHandler(async () => {
  const current = router.currentRoute.value;
  if (checkingSession || !current.path.startsWith('/admin') || current.meta.adminPublic) return;
  checkingSession = true;
  try {
    await getSession();
  } catch (error) {
    if (error?.status !== 401) return;
    queryClient.removeQueries({ queryKey: ['admin-session'] });
    router.replace({
      path: '/admin/login',
      query: { redirect: current.fullPath, sesi: 'berakhir' },
    });
  } finally {
    checkingSession = false;
  }
});

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.use(VueQueryPlugin, { queryClient });
app.mount('#app');
