<script setup>
// Tema admin hanya dimuat di chunk admin (tidak bocor ke halaman responden).
// Font Plus Jakarta Sans sudah dimuat global di main.js.
import '@/styles/admin-theme.css';

import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterView, useRoute } from 'vue-router';

import AdminHeader from '@/components/admin/AdminHeader.vue';
import AdminMenuSheet from '@/components/admin/AdminMenuSheet.vue';
import AdminSidebar from '@/components/admin/AdminSidebar.vue';
import { useAdminRealtime } from '@/composables/useAdminRealtime.js';
import { useAdminUiStore } from '@/stores/admin-ui.js';

const route = useRoute();
const ui = useAdminUiStore();
const isLogin = computed(() => route.meta.adminPublic === true);
// Nama rute kosong = router belum siap; jangan menyambung sebelum tahu ini bukan halaman publik.
useAdminRealtime(() => route.matched.length > 0 && !isLogin.value);

// Setelah login berhasil: menu, header, lalu isi halaman masuk bergilir sekali (admin-theme.css).
const ENTRY_MS = 1400;
const entering = ref(false);
let entryTimer = null;
watch(isLogin, (login) => {
  if (login || !ui.consumeEntry()) return;
  entering.value = true;
  clearTimeout(entryTimer);
  entryTimer = setTimeout(() => (entering.value = false), ENTRY_MS);
});

// Warna bilah browser HP mengikuti latar tema admin.
const THEME_COLOR = { light: '#E0E5EC', dark: '#252B3A' };

let prevTitle = '';
let themeMeta = null;
let prevThemeColor = null;
onMounted(() => {
  prevTitle = document.title;
  document.title = 'Admin · Survei Konsumen';
  themeMeta = document.querySelector('meta[name="theme-color"]');
  prevThemeColor = themeMeta?.getAttribute('content');
  themeMeta?.setAttribute('content', THEME_COLOR[ui.theme]);
});
watch(
  () => ui.theme,
  (theme) => themeMeta?.setAttribute('content', THEME_COLOR[theme]),
);
onBeforeUnmount(() => {
  clearTimeout(entryTimer);
  document.title = prevTitle;
  if (themeMeta && prevThemeColor) themeMeta.setAttribute('content', prevThemeColor);
});
</script>

<template>
  <div
    id="admin-root"
    class="theme-admin flex min-h-dvh bg-background font-sans text-foreground"
    :class="entering && 'admin-entry'"
    :data-theme="ui.theme"
  >
    <AdminSidebar v-if="!isLogin" />
    <main class="min-w-0 flex-1">
      <RouterView v-if="isLogin" />
      <template v-else>
        <AdminHeader />
        <!-- pb-24 di HP: ruang agar baris terakhir tidak tertutup tombol Menu melayang. -->
        <div class="mx-auto max-w-[1600px] px-4 pb-24 pt-6 md:px-6 md:pb-10 md:pt-8">
          <RouterView v-slot="{ Component, route: current }">
            <Transition name="admin-page" mode="out-in">
              <component :is="Component" :key="current.path" />
            </Transition>
          </RouterView>
        </div>
      </template>
    </main>
    <AdminMenuSheet v-if="!isLogin" />
  </div>
</template>
