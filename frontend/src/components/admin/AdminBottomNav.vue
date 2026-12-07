<script setup>
import { LogOut } from '@lucide/vue';
import { onBeforeUnmount, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

import { useAdminLogout } from '@/composables/useAdminLogout.js';
import { cn } from '@/lib/utils.js';

import { ADMIN_NAV_ITEMS, isNavActive } from './nav-items.js';

/**
 * Menu bawah melayang khusus HP (< 768 px). Menu dengan sub-halaman membuka popup
 * di atas ikonnya; menu lain langsung pindah halaman.
 */
const ITEM_CLASS =
  'flex min-h-[52px] w-full flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[10px] font-medium leading-tight transition-colors';

const route = useRoute();
const logout = useAdminLogout();
const openHref = ref(null);
const navRef = ref(null);

function popupPosition(index) {
  if (index === 0) return 'left-0';
  if (index === ADMIN_NAV_ITEMS.length - 1) return 'right-0';
  return 'left-1/2 -translate-x-1/2';
}

function stateClass(href) {
  return isNavActive(route.path, href)
    ? 'bg-primary/15 text-primary'
    : 'text-muted-foreground hover:text-foreground';
}

function close() {
  openHref.value = null;
}

function onPointer(e) {
  if (navRef.value && !navRef.value.contains(e.target)) close();
}
function onKey(e) {
  if (e.key === 'Escape') close();
}

// Tutup popup saat ketuk di luar menu atau menekan Escape.
watch(openHref, (open) => {
  document.removeEventListener('pointerdown', onPointer);
  window.removeEventListener('keydown', onKey);
  if (open) {
    document.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKey);
  }
});
watch(() => route.path, close);

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointer);
  window.removeEventListener('keydown', onKey);
});

async function onLogout() {
  close();
  await logout();
}
</script>

<template>
  <nav
    ref="navRef"
    aria-label="Menu admin (bawah)"
    class="fixed inset-x-3 bottom-3 z-40 rounded-2xl border bg-card/95 p-1.5 shadow-glow-purple-sm backdrop-blur md:hidden"
    style="margin-bottom: env(safe-area-inset-bottom)"
  >
    <ul class="grid grid-cols-7 gap-0.5">
      <li v-for="(item, index) in ADMIN_NAV_ITEMS" :key="item.href" class="relative">
        <RouterLink
          v-if="!item.children"
          :to="item.href"
          :aria-current="isNavActive(route.path, item.href) ? 'page' : undefined"
          :class="cn(ITEM_CLASS, stateClass(item.href))"
          @click="close"
        >
          <component :is="item.icon" class="size-5 shrink-0" aria-hidden="true" />
          <span class="max-w-full truncate">{{ item.label }}</span>
        </RouterLink>
        <template v-else>
          <button
            type="button"
            :aria-expanded="openHref === item.href"
            :aria-controls="`admin-popup-${item.label.toLowerCase()}`"
            :class="
              cn(
                ITEM_CLASS,
                stateClass(item.href),
                openHref === item.href && 'text-foreground shadow-glow-pink-sm',
              )
            "
            @click="openHref = openHref === item.href ? null : item.href"
          >
            <component :is="item.icon" class="size-5 shrink-0" aria-hidden="true" />
            <span class="max-w-full truncate">{{ item.label }}</span>
          </button>
          <div
            v-if="openHref === item.href"
            :id="`admin-popup-${item.label.toLowerCase()}`"
            :class="
              cn(
                'absolute bottom-full mb-3 w-48 rounded-xl border bg-card p-1.5 shadow-glow-purple-sm',
                popupPosition(index),
              )
            "
          >
            <p
              class="px-3 pb-1 pt-1.5 font-display text-lg tracking-wider text-muted-foreground"
              aria-hidden="true"
            >
              {{ item.label }}
            </p>
            <ul>
              <li v-for="sub in item.children" :key="sub.href">
                <RouterLink
                  :to="sub.href"
                  :aria-current="route.path === sub.href ? 'page' : undefined"
                  :class="
                    cn(
                      'flex min-h-touch items-center rounded-lg px-3 text-sm font-medium',
                      route.path === sub.href
                        ? 'bg-primary/15 text-primary'
                        : 'text-foreground hover:bg-accent',
                    )
                  "
                  @click="close"
                >
                  {{ sub.label }}
                </RouterLink>
              </li>
              <li v-if="item.withLogout">
                <button
                  type="button"
                  class="flex min-h-touch w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-destructive hover:bg-destructive/15"
                  @click="onLogout"
                >
                  <LogOut class="size-4" aria-hidden="true" />
                  Keluar
                </button>
              </li>
            </ul>
          </div>
        </template>
      </li>
    </ul>
  </nav>
</template>
