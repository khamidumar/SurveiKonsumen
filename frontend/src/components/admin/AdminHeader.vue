<script setup>
import { LogOut } from '@lucide/vue';

import BrandLogo from '@/components/BrandLogo.vue';
import AdminProfileMenu from '@/components/admin/AdminProfileMenu.vue';
import ThemeSwitch from '@/components/admin/ThemeSwitch.vue';
import { Button } from '@/components/ui/button';
import { useAdminLogout } from '@/composables/useAdminLogout.js';

/**
 * Header admin (semua ukuran layar): tombol ganti tema terang/gelap, menu profil, dan tombol Keluar.
 * Di HP juga menampilkan nama aplikasi karena sidebar tidak tampil.
 */
const logout = useAdminLogout();
</script>

<template>
  <header
    class="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background px-4 admin:border-b-0 admin:shadow-nm-head md:h-16 md:px-6"
  >
    <!-- Di HP hanya logo (nama tidak muat di samping tiga tombol); di desktop logo ada di sidebar. -->
    <div class="flex-1 md:invisible">
      <BrandLogo img-class="size-7" />
    </div>
    <ThemeSwitch />
    <AdminProfileMenu />
    <Button variant="outline" class="px-3" @click="logout()">
      <LogOut aria-hidden="true" />
      Keluar
    </Button>
  </header>
</template>
