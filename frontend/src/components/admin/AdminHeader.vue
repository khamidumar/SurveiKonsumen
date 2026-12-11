<script setup>
import { LogOut, Moon, Sun } from '@lucide/vue';
import { computed } from 'vue';

import AdminProfileMenu from '@/components/admin/AdminProfileMenu.vue';
import { Button } from '@/components/ui/button';
import { useAdminLogout } from '@/composables/useAdminLogout.js';
import { useAdminUiStore } from '@/stores/admin-ui.js';

/**
 * Header admin (semua ukuran layar): tombol ganti tema terang/gelap, menu profil, dan tombol Keluar.
 * Di HP juga menampilkan nama aplikasi karena sidebar tidak tampil.
 */
const ui = useAdminUiStore();
const logout = useAdminLogout();

const isDark = computed(() => ui.theme === 'dark');
// Teks tombol menyebut tema tujuan; nama aksesibel memuat teks itu (WCAG 2.5.3).
const themeText = computed(() => (isDark.value ? 'Terang' : 'Gelap'));
const themeName = computed(() => `Ganti ke tema ${themeText.value.toLowerCase()}`);
</script>

<template>
  <header
    class="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background px-4 admin:border-b-0 admin:shadow-nm-head md:h-16 md:px-6"
  >
    <p class="flex-1 truncate text-base font-bold tracking-tight md:invisible">Survei Konsumen</p>
    <Button
      variant="ghost"
      class="px-3"
      :aria-label="themeName"
      :title="themeName"
      @click="ui.toggleTheme()"
    >
      <component :is="isDark ? Sun : Moon" aria-hidden="true" />
      <span class="hidden sm:inline">{{ themeText }}</span>
    </Button>
    <AdminProfileMenu />
    <Button variant="outline" class="px-3" @click="logout()">
      <LogOut aria-hidden="true" />
      Keluar
    </Button>
  </header>
</template>
