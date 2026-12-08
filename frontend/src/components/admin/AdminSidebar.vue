<script setup>
import { LogOut, ShoppingBag } from '@lucide/vue';
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

import { useAdminLogout } from '@/composables/useAdminLogout.js';
import { cn } from '@/lib/utils.js';
import { useAdminUiStore } from '@/stores/admin-ui.js';

import { ADMIN_NAV_ITEMS, isNavActive } from './nav-items.js';

/**
 * Sidebar admin desktop (>= 768 px). Menekan logo menciutkan/membesarkan sidebar;
 * status disimpan di cookie `admin_sidebar`. Di HP navigasi memakai AdminBottomNav.
 */
const route = useRoute();
const ui = useAdminUiStore();
const logout = useAdminLogout();

const collapsed = computed(() => ui.sidebarCollapsed);
const labelClass = computed(() => cn('truncate', collapsed.value && 'sr-only'));
const toggleLabel = computed(() => (collapsed.value ? 'Besarkan menu' : 'Ciutkan menu'));
// WCAG 2.5.3: nama aksesibel memuat teks yang terlihat (logo kata "SurveiKonsumen"), agar
// pengguna kontrol suara bisa menyebut apa yang mereka lihat. Saat ciut, teks logo tersembunyi.
const toggleName = computed(() =>
  collapsed.value ? toggleLabel.value : `SurveiKonsumen, ${toggleLabel.value.toLowerCase()}`,
);
</script>

<template>
  <!-- Pengganjal lebar agar konten tidak tertutup sidebar fixed. -->
  <div
    aria-hidden="true"
    :class="cn('hidden shrink-0 transition-[width] md:block', collapsed ? 'w-16' : 'w-60')"
  />
  <aside
    id="admin-sidebar"
    :data-collapsed="collapsed ? 'true' : 'false'"
    :class="
      cn(
        'fixed inset-y-0 left-0 z-40 hidden flex-col border-r bg-card transition-[width] md:flex',
        collapsed ? 'w-16' : 'w-60',
      )
    "
  >
    <button
      type="button"
      aria-controls="admin-sidebar"
      :aria-expanded="!collapsed"
      :aria-label="toggleName"
      :title="toggleLabel"
      class="group flex h-16 shrink-0 items-center gap-3 border-b px-3 text-left"
      @click="ui.toggleSidebar()"
    >
      <span
        class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-neon text-white transition group-hover:shadow-glow-pink-md"
      >
        <ShoppingBag class="size-5" aria-hidden="true" />
      </span>
      <span
        :class="cn(labelClass, 'font-display text-2xl leading-none tracking-wider')"
        aria-hidden="true"
      >
        Survei<span class="text-primary">Konsumen</span>
      </span>
    </button>

    <nav aria-label="Menu admin" class="flex-1 overflow-y-auto overflow-x-hidden py-3">
      <ul class="space-y-1 px-2">
        <li v-for="item in ADMIN_NAV_ITEMS" :key="item.href">
          <RouterLink
            :to="item.href"
            :title="item.label"
            :aria-current="isNavActive(route.path, item.href) ? 'page' : undefined"
            :class="
              cn(
                'flex min-h-touch items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                isNavActive(route.path, item.href)
                  ? 'bg-primary/15 text-primary shadow-glow-pink-sm'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground',
              )
            "
          >
            <component :is="item.icon" class="size-5 shrink-0" aria-hidden="true" />
            <span :class="labelClass">{{ item.label }}</span>
          </RouterLink>
        </li>
      </ul>
    </nav>

    <div class="border-t p-2">
      <button
        type="button"
        title="Keluar"
        class="flex min-h-touch w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
        @click="logout()"
      >
        <LogOut class="size-5 shrink-0" aria-hidden="true" />
        <span :class="labelClass">Keluar</span>
      </button>
    </div>
  </aside>
</template>
