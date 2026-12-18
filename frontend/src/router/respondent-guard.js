import { getMe, getPublicStatus } from '@/api/respondent.js';
import { queryClient } from '@/lib/query-client.js';

/** Profil responden dari server (selalu segar) atau null bila tanpa sesi. */
export async function fetchMe() {
  try {
    return await queryClient.fetchQuery({ queryKey: ['me'], queryFn: getMe, staleTime: 0 });
  } catch (error) {
    if (error?.status === 401) return null;
    throw error;
  }
}

/**
 * Guard halaman responden: tanpa sesi → '/', status tidak sesuai tahap → nextRoute dari
 * server (server tetap memvalidasi status di setiap endpoint).
 */
export async function respondentGuard(to) {
  const stages = to.matched.flatMap((r) => r.meta.stages ?? []);
  if (stages.length === 0) return true;
  let me;
  try {
    me = await fetchMe();
  } catch {
    // Server tak terjangkau (jaringan putus / 5xx): jangan biarkan halaman kosong.
    return { path: '/koneksi', query: { dari: to.fullPath }, replace: true };
  }
  if (!me) return { path: '/' };
  if (!stages.includes(me.respondent.status)) return { path: me.nextRoute, replace: true };
  return true;
}

/**
 * Halaman publik (/, /mulai, /ditutup): sesi yang masih berlaku dan belum selesai langsung
 * kembali ke tahap terakhirnya, jadi membuka link survei lagi = melanjutkan (PRD v1.32).
 */
export async function activeSessionGuard() {
  try {
    const me = await fetchMe();
    if (me && me.respondent.status !== 'COMPLETED') return { path: me.nextRoute, replace: true };
  } catch {
    // server tidak terjangkau: halaman publik tetap boleh tampil
  }
  return true;
}

/** /mulai: survei ditutup (dan bukan pratinjau) → /ditutup. */
export async function registrationOpenGuard() {
  try {
    const status = await queryClient.fetchQuery({
      queryKey: ['public-status'],
      queryFn: getPublicStatus,
      staleTime: 0,
    });
    if (!status.surveyOpen && !status.preview) return { path: '/ditutup' };
  } catch {
    // status tidak terbaca: biarkan server yang menolak saat submit
  }
  return true;
}
