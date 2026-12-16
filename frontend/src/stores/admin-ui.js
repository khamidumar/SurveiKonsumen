import { defineStore } from 'pinia';
import { ref } from 'vue';

// Preferensi tampilan admin. Bukan data sensitif; disimpan di cookie ber-path /admin.
export const SIDEBAR_COOKIE = 'admin_sidebar';
export const THEME_COOKIE = 'admin_theme';
export const ADMIN_THEMES = ['light', 'dark'];

const COOKIE_TAIL = 'path=/admin; max-age=31536000; samesite=lax';

function readCookie(name) {
  const prefix = `${name}=`;
  const found = document.cookie.split('; ').find((c) => c.startsWith(prefix));
  return found ? found.slice(prefix.length) : null;
}

function readCollapsed() {
  return readCookie(SIDEBAR_COOKIE) === 'collapsed';
}

/** Nilai cookie hanya dipakai bila persis salah satu tema; selain itu ikut pengaturan OS. */
function readTheme() {
  const saved = readCookie(THEME_COOKIE);
  if (ADMIN_THEMES.includes(saved)) return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export const useAdminUiStore = defineStore('admin-ui', () => {
  // Dibaca sinkron saat store dibuat sehingga lebar sidebar dan tema benar sejak render pertama.
  const sidebarCollapsed = ref(readCollapsed());
  const theme = ref(readTheme());

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value;
    document.cookie = `${SIDEBAR_COOKIE}=${sidebarCollapsed.value ? 'collapsed' : 'expanded'}; ${COOKIE_TAIL}`;
  }

  // Dipanggil saat login: admin selalu masuk dengan sidebar terbuka.
  function resetSidebar() {
    sidebarCollapsed.value = false;
    document.cookie = `${SIDEBAR_COOKIE}=expanded; ${COOKIE_TAIL}`;
  }

  // Sekali setelah login berhasil: AdminLayout memutar animasi masuk bergilir lalu mereset.
  const entryPending = ref(false);
  function markEntry() {
    entryPending.value = true;
  }
  function consumeEntry() {
    const pending = entryPending.value;
    entryPending.value = false;
    return pending;
  }

  function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark';
    document.cookie = `${THEME_COOKIE}=${theme.value}; ${COOKIE_TAIL}`;
  }

  return {
    sidebarCollapsed,
    toggleSidebar,
    resetSidebar,
    theme,
    toggleTheme,
    entryPending,
    markEntry,
    consumeEntry,
  };
});
