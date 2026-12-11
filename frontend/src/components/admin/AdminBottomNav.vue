<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

import { cn } from '@/lib/utils.js';

import { ADMIN_NAV_ITEMS, isNavActive } from './nav-items.js';

/**
 * Menu bawah melayang khusus HP (< 768 px). Menu dengan sub-halaman membuka popup
 * di atas ikonnya; menu lain langsung pindah halaman. Tombol Keluar ada di AdminHeader.
 * Bayangan dipakai karena menu ini melayang di atas konten yang bergulir.
 */
const ITEM_CLASS =
  'flex min-h-[52px] w-full flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 text-[10px] font-medium leading-tight transition-colors';

const route = useRoute();
const openHref = ref(null);
const navRef = ref(null);

function popupPosition(index) {
  if (index === 0) return 'left-0';
  if (index === ADMIN_NAV_ITEMS.length - 1) return 'right-0';
  return 'left-1/2 -translate-x-1/2';
}

// Penanda aktif = satu elemen yang meluncur (translateX per kolom); item aktif hanya menebal.
const activeIndex = computed(() =>
  ADMIN_NAV_ITEMS.findIndex((i) => isNavActive(route.path, i.href)),
);

function stateClass(href) {
  return isNavActive(route.path, href)
    ? 'font-semibold text-primary'
    : 'text-muted-foreground hover:text-foreground active:bg-accent';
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
</script>

<template>
  <nav
    ref="navRef"
    aria-label="Menu admin (bawah)"
    class="fixed inset-x-3 bottom-3 z-40 rounded-xl border bg-card p-1.5 shadow-lg shadow-black/10 md:hidden"
    style="margin-bottom: env(safe-area-inset-bottom)"
  >
    <ul class="relative grid grid-cols-7 gap-0.5" :style="{ '--i': Math.max(0, activeIndex) }">
      <li
        aria-hidden="true"
        :class="
          cn(
            'nav-slide pointer-events-none absolute inset-y-0 left-0 w-[calc((100%-0.75rem)/7)] rounded-lg bg-primary/10 admin:bg-background admin:shadow-nm-inset-sm',
            activeIndex < 0 && 'opacity-0',
          )
        "
        style="transform: translateX(calc(var(--i) * (100% + 0.125rem)))"
      />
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
                openHref === item.href && 'bg-accent text-foreground',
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
                'absolute bottom-full mb-3 w-48 rounded-lg border bg-card p-1.5 shadow-lg shadow-black/10 admin:border-transparent admin:shadow-nm',
                popupPosition(index),
              )
            "
          >
            <p
              class="px-3 pb-1 pt-1.5 text-xs font-medium text-muted-foreground"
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
                      'flex min-h-touch items-center rounded-md px-3 text-sm font-medium',
                      route.path === sub.href
                        ? 'bg-primary/10 font-semibold text-primary'
                        : 'text-foreground hover:bg-accent active:bg-accent',
                    )
                  "
                  @click="close"
                >
                  {{ sub.label }}
                </RouterLink>
              </li>
            </ul>
          </div>
        </template>
      </li>
    </ul>
  </nav>
</template>
