import { useQueryClient } from '@tanstack/vue-query';
import { useRouter } from 'vue-router';

import { logout } from '@/api/admin/auth.js';

/** Logout admin: hapus cookie sesi di server lalu kembali ke halaman login. */
export function useAdminLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return async () => {
    await logout().catch(() => undefined);
    queryClient.clear();
    await router.push('/admin/login');
  };
}
