import { getSession } from '@/api/admin/auth.js';
import { queryClient } from '@/lib/query-client.js';

/** Sesi admin (cache 15 dtk) atau null bila tidak login. */
export async function fetchAdminSession() {
  try {
    return await queryClient.fetchQuery({
      queryKey: ['admin-session'],
      queryFn: getSession,
      staleTime: 15_000,
    });
  } catch (error) {
    if (error?.status === 401) return null;
    throw error;
  }
}

/** Guard halaman /admin/** (kecuali login): tanpa sesi -> /admin/login. */
export async function adminGuard(to) {
  if (!to.matched.some((r) => r.meta.requiresAdmin)) return true;
  const session = await fetchAdminSession();
  if (!session) {
    const back = to.fullPath === '/admin' ? undefined : to.fullPath;
    return { path: '/admin/login', query: back ? { redirect: back } : {} };
  }
  return true;
}
