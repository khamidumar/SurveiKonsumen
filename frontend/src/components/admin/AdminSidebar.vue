<script setup>
import { PanelLeftClose } from '@lucide/vue';
import { computed, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils.js';
import { useAdminUiStore } from '@/stores/admin-ui.js';

import { ADMIN_NAV_ITEMS, isNavActive } from './nav-items.js';
import { useNavIndicator } from './use-nav-indicator.js';

/**
 * Sidebar admin desktop (>= 768 px), tinta gelap di kedua tema. Tombol nama aplikasi
 * menciutkan/membesarkan sidebar; status disimpan di cookie `admin_sidebar`.
 * Di HP navigasi memakai AdminBottomNav; tombol Keluar dan tema ada di AdminHeader.
 */
const route = useRoute();
const ui = useAdminUiStore();

const collapsed = computed(() => ui.sidebarCollapsed);
const labelClass = computed(() => cn('truncate', collapsed.value && 'sr-only'));
const toggleLabel = computed(() => (collapsed.value ? 'Besarkan menu' : 'Ciutkan menu'));
// WCAG 2.5.3: nama aksesibel memuat teks yang terlihat, agar pengguna kontrol suara bisa
// menyebut apa yang mereka lihat. Saat ciut, teks nama aplikasi tersembunyi.
const toggleName = computed(() =>
  collapsed.value ? toggleLabel.value : `Survei Konsumen, ${toggleLabel.value.toLowerCase()}`,
);

// Penanda aktif = satu elemen (latar terang + garis aksen di tepi kiri) yang meluncur ke menu
// aktif; tautan aktif hanya menebal. Penanda tetap ada saat sidebar ciut (hanya ikon).
const listRef = ref(null);
const indicator = useNavIndicator(listRef, () => `${route.path}|${collapsed.value}`);
const indicatorStyle = computed(() => ({
  height: `${indicator.height.value}px`,
  transform: `translateY(${indicator.top.value}px)`,
  opacity: indicator.visible.value ? 1 : 0,
}));

const INDICATOR_BASE =
  "pointer-events-none absolute inset-x-2 top-0 z-0 !mt-0 rounded-md bg-sidebar-active admin:shadow-nm-inset-sm before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-sidebar-mark before:content-['']";
const indicatorClass = computed(() => cn(INDICATOR_BASE, indicator.animate.value && 'nav-slide'));

const linkClass = (href) =>
  cn(
    'relative z-[1] flex min-h-touch items-center gap-3 rounded-md px-3 text-sm transition-colors',
    isNavActive(route.path, href)
      ? 'font-semibold text-sidebar-foreground'
      : 'font-medium text-sidebar-muted hover:bg-sidebar-active/60 hover:text-sidebar-foreground active:bg-sidebar-active',
  );
</script>

<template>
  <!-- Pengganjal lebar agar konten tidak tertutup sidebar fixed. -->
  <div
    aria-hidden="true"
    :class="cn('hidden shrink-0 transition-[width] md:block', collapsed ? 'w-16' : 'w-60')"
  />
  <!-- Cincin fokus memakai aksen terang sidebar agar tetap kontras di latar tinta. -->
  <aside
    id="admin-sidebar"
    :data-collapsed="collapsed ? 'true' : 'false'"
    :class="
      cn(
        'fixed inset-y-0 left-0 z-40 hidden flex-col bg-sidebar text-sidebar-foreground transition-[width] admin:shadow-nm-side md:flex [&_:focus-visible]:ring-sidebar-mark [&_:focus-visible]:ring-offset-sidebar',
        collapsed ? 'w-16' : 'w-60',
      )
    "
  >
    <TooltipProvider :delay-duration="0" :skip-delay-duration="0">
      <Tooltip :disabled="!collapsed">
        <TooltipTrigger as-child>
          <button
            type="button"
            aria-controls="admin-sidebar"
            :aria-expanded="!collapsed"
            :aria-label="toggleName"
            :class="
              cn(
                'flex h-16 shrink-0 items-center gap-2 px-4 text-left transition-colors hover:bg-sidebar-active/60',
                collapsed && 'justify-center px-0',
              )
            "
            @click="ui.toggleSidebar()"
          >
            <!-- Gambar logo dekoratif: nama aksesibel tombol sudah dari aria-label di atas. -->
            <span
              :class="
                cn(
                  'flex min-w-0 items-center gap-2.5 text-base font-bold tracking-tight',
                  !collapsed && 'flex-1',
                )
              "
              aria-hidden="true"
            >
              <img src="/logo.png" width="159" height="159" alt="" class="size-7 shrink-0" />
              <span :class="labelClass">Survei Konsumen</span>
            </span>
            <PanelLeftClose
              v-if="!collapsed"
              class="size-5 shrink-0 text-sidebar-muted"
              aria-hidden="true"
            />
          </button>
        </TooltipTrigger>
        <TooltipContent to="#admin-root" side="right">{{ toggleLabel }}</TooltipContent>
      </Tooltip>

      <nav aria-label="Menu admin" class="flex-1 overflow-y-auto overflow-x-hidden pb-4">
        <ul ref="listRef" class="relative space-y-0.5 px-2">
          <template v-for="item in ADMIN_NAV_ITEMS" :key="item.href">
            <li v-if="item.group" aria-hidden="true" class="pb-1 pt-5">
              <span v-if="!collapsed" class="px-3 text-xs font-medium text-sidebar-muted">
                {{ item.group }}
              </span>
              <span v-else class="mx-3 block h-px bg-sidebar-active" />
            </li>
            <li :data-active="isNavActive(route.path, item.href)">
              <Tooltip :disabled="!collapsed">
                <TooltipTrigger as-child>
                  <RouterLink
                    :to="item.href"
                    :aria-current="isNavActive(route.path, item.href) ? 'page' : undefined"
                    :class="linkClass(item.href)"
                  >
                    <component :is="item.icon" class="size-5 shrink-0" aria-hidden="true" />
                    <span :class="labelClass">{{ item.label }}</span>
                  </RouterLink>
                </TooltipTrigger>
                <TooltipContent to="#admin-root" side="right">{{ item.label }}</TooltipContent>
              </Tooltip>
            </li>
          </template>
          <li aria-hidden="true" :style="indicatorStyle" :class="indicatorClass" />
        </ul>
      </nav>
    </TooltipProvider>
  </aside>
</template>
