import { defineStore } from 'pinia';
import { ref } from 'vue';

// Preferensi tampilan sidebar admin ("collapsed" | "expanded"). Bukan data sensitif.
export const SIDEBAR_COOKIE = 'admin_sidebar';

function readCollapsed() {
  return document.cookie.split('; ').some((c) => c === `${SIDEBAR_COOKIE}=collapsed`);
}

export const useAdminUiStore = defineStore('admin-ui', () => {
  // Dibaca sinkron saat store dibuat sehingga lebar sidebar benar sejak render pertama.
  const sidebarCollapsed = ref(readCollapsed());

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value;
    document.cookie = `${SIDEBAR_COOKIE}=${sidebarCollapsed.value ? 'collapsed' : 'expanded'}; path=/admin; max-age=31536000; samesite=lax`;
  }

  return { sidebarCollapsed, toggleSidebar };
});
