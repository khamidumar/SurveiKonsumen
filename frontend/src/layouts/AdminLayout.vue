<script setup>
// Font & tema RetroWave hanya dimuat di chunk admin (tidak bocor ke halaman responden).
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import '@fontsource/bebas-neue/400.css';
import '@/styles/admin-retrowave.css';

import { computed, onBeforeUnmount, onMounted } from 'vue';
import { RouterView, useRoute } from 'vue-router';

import AdminBottomNav from '@/components/admin/AdminBottomNav.vue';
import AdminSidebar from '@/components/admin/AdminSidebar.vue';

const route = useRoute();
const isLogin = computed(() => route.path === '/admin/login');

let prevTitle = '';
let themeMeta = null;
let prevThemeColor = null;
onMounted(() => {
  prevTitle = document.title;
  document.title = 'Admin — Survei Konsumen';
  themeMeta = document.querySelector('meta[name="theme-color"]');
  prevThemeColor = themeMeta?.getAttribute('content');
  themeMeta?.setAttribute('content', '#0A0A2E');
});
onBeforeUnmount(() => {
  document.title = prevTitle;
  if (themeMeta && prevThemeColor) themeMeta.setAttribute('content', prevThemeColor);
});
</script>

<template>
  <div class="theme-retrowave flex min-h-dvh bg-background font-sans text-foreground">
    <AdminSidebar v-if="!isLogin" />
    <main class="min-w-0 flex-1">
      <RouterView v-if="isLogin" />
      <!-- pb-28 di HP: ruang untuk menu bawah melayang. -->
      <div v-else class="mx-auto max-w-6xl px-4 pb-28 pt-8 md:pb-8">
        <RouterView />
      </div>
    </main>
    <AdminBottomNav v-if="!isLogin" />
  </div>
</template>
