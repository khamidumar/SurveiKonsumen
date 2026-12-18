import { createRouter, createWebHistory } from 'vue-router';

import { adminGuard } from './admin-guard.js';
import { activeSessionGuard, registrationOpenGuard, respondentGuard } from './respondent-guard.js';

const AdminLayout = () => import('../layouts/AdminLayout.vue');

const SURVEY_STAGES = ['REGISTERED', 'SURVEYING'];

const adminChildren = [
  { path: '', component: () => import('../pages/admin/DashboardPage.vue') },
  { path: 'pengaturan', component: () => import('../pages/admin/SettingsPage.vue') },
  { path: 'akun', component: () => import('../pages/admin/AccountPage.vue') },
  { path: 'akun/akses', component: () => import('../pages/admin/AdminAccessPage.vue') },
  { path: 'soal', component: () => import('../pages/admin/QuestionsPage.vue') },
  { path: 'soal/impor', component: () => import('../pages/admin/QuestionImportPage.vue') },
  {
    path: 'soal/gambar-massal',
    component: () => import('../pages/admin/QuestionImageBulkPage.vue'),
  },
  { path: 'produk', component: () => import('../pages/admin/ProductsPage.vue') },
  { path: 'produk/impor', component: () => import('../pages/admin/ProductImportPage.vue') },
  {
    path: 'produk/foto-massal',
    component: () => import('../pages/admin/ProductPhotoBulkPage.vue'),
  },
  { path: 'responden', component: () => import('../pages/admin/RespondentsPage.vue') },
  { path: 'responden/:id', component: () => import('../pages/admin/RespondentDetailPage.vue') },
  { path: 'ekspor', component: () => import('../pages/admin/DataExportPage.vue') },
  { path: 'pratinjau', component: () => import('../pages/admin/PreviewPage.vue') },
  {
    path: ':pathMatch(.*)*',
    component: () => import('../pages/public/NotFoundPage.vue'),
  },
].map((r) => ({ ...r, meta: { requiresAdmin: true } }));

export const routes = [
  {
    path: '/',
    name: 'landing',
    component: () => import('../pages/public/LandingPage.vue'),
    beforeEnter: activeSessionGuard,
  },
  {
    path: '/mulai',
    component: () => import('../pages/public/StartPage.vue'),
    beforeEnter: [activeSessionGuard, registrationOpenGuard],
    meta: { title: 'Mulai Survei | Survei Konsumen' },
  },
  // Halaman kode lanjut dihapus di PRD v1.32; link lama diarahkan ke beranda.
  { path: '/lanjutkan', redirect: '/' },
  {
    path: '/ditutup',
    component: () => import('../pages/public/ClosedPage.vue'),
    beforeEnter: activeSessionGuard,
  },
  {
    path: '/sesi-berakhir',
    component: () => import('../pages/public/SessionExpiredPage.vue'),
    meta: { title: 'Sesi Berakhir | Survei Konsumen' },
  },
  {
    path: '/koneksi',
    component: () => import('../pages/public/ConnectionPage.vue'),
    meta: { title: 'Koneksi Bermasalah | Survei Konsumen' },
  },
  {
    path: '/',
    component: () => import('../layouts/RespondentLayout.vue'),
    children: [
      {
        path: 'petunjuk',
        component: () => import('../pages/respondent/InstructionsPage.vue'),
        meta: { stages: SURVEY_STAGES, title: 'Petunjuk Pengisian | Survei Konsumen' },
      },
      {
        path: 'survei',
        component: () => import('../pages/respondent/SurveyPage.vue'),
        meta: { stages: SURVEY_STAGES },
      },
      {
        path: 'simulasi',
        component: () => import('../pages/respondent/ShoppingIntroPage.vue'),
        meta: { stages: ['SHOPPING'], title: 'Simulasi Belanja | Survei Konsumen' },
      },
      {
        path: 'belanja',
        component: () => import('../pages/respondent/ShopPage.vue'),
        meta: { stages: ['SHOPPING'], title: 'Belanja | Survei Konsumen' },
      },
      {
        path: 'selesai',
        component: () => import('../pages/respondent/DonePage.vue'),
        meta: { stages: ['COMPLETED'], title: 'Struk Belanja | Survei Konsumen' },
      },
    ],
  },
  {
    path: '/admin',
    component: AdminLayout,
    children: [
      // Halaman tanpa sesi: tampil tanpa sidebar/header admin (meta.adminPublic).
      {
        path: 'login',
        component: () => import('../pages/admin/LoginPage.vue'),
        meta: { adminPublic: true },
      },
      {
        path: 'lupa-password',
        component: () => import('../pages/admin/ForgotPasswordPage.vue'),
        meta: { adminPublic: true },
      },
      {
        path: 'reset-password',
        component: () => import('../pages/admin/ResetPasswordPage.vue'),
        meta: { adminPublic: true },
      },
      ...adminChildren,
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    component: () => import('../pages/public/NotFoundPage.vue'),
    meta: { title: 'Halaman Tidak Ditemukan | Survei Konsumen' },
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach(adminGuard);
router.beforeEach(respondentGuard);

const DEFAULT_TITLE = 'Survei Konsumen | Simulasi Belanja Marketplace';
// Judul halaman admin diatur AdminLayout.
router.afterEach((to) => {
  if (to.path.startsWith('/admin')) return;
  document.title = to.meta.title ?? DEFAULT_TITLE;
});
