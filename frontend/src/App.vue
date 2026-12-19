<script setup>
import 'vue-sonner/style.css';

import { computed, watchEffect } from 'vue';
import { RouterView, useRoute } from 'vue-router';

import TicketTransition from '@/components/respondent/TicketTransition.vue';
import { Toaster } from '@/components/ui/sonner';
import { useAdminUiStore } from '@/stores/admin-ui.js';

const route = useRoute();
const ui = useAdminUiStore();
const isAdmin = computed(() => route.path.startsWith('/admin'));
// Tema Stempel di <html> agar overlay yang di-portal ke <body> ikut. Menunggu rute pertama
// selesai supaya halaman admin tidak sempat memakainya.
watchEffect(() => {
  document.documentElement.classList.toggle(
    'theme-stamp',
    route.matched.length > 0 && !isAdmin.value,
  );
});
// Toast ada di luar #admin-root, jadi di halaman admin ia memakai token tema admin sendiri
// (terang/gelap sesuai pilihan), dan muncul di pojok kanan bawah, di atas tombol Menu HP.
// Di halaman responden tetap di tengah atas.
const MOBILE_OFFSET = { bottom: '104px', left: '16px', right: '16px' };
</script>

<template>
  <RouterView />
  <TicketTransition v-if="!isAdmin" />
  <div :class="isAdmin && 'theme-admin'" :data-theme="isAdmin ? ui.theme : undefined">
    <Toaster
      :position="isAdmin ? 'bottom-right' : 'top-center'"
      :mobile-offset="isAdmin ? MOBILE_OFFSET : undefined"
      :close-button="false"
    />
  </div>
</template>
