<script setup>
import { ChevronLeft, LayoutGrid, X } from '@lucide/vue';
import { computed, nextTick, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Button } from '@/components/ui/button';

import { ADMIN_MENU_GROUPS, findNavPage, isNavActive, pushRecent } from './nav-items.js';
import { useMenuSheet } from './use-menu-sheet.js';

/**
 * Menu admin di HP (< 768 px): satu tombol ikon di kanan bawah (dekat jempol kanan) yang membuka
 * sheet berisi "Terakhir dibuka" dan semua menu per kelompok. Soal dan Produk masuk dua langkah
 * ke sub-halamannya. Sheet tumbuh dari tombol, ikon berputar jadi silang, menu muncul berurutan,
 * dan ubin yang dipilih menyala sebentar sebelum sheet menutup (gerak ada di <style>, mati bila
 * prefers-reduced-motion). Tujuan memakai <a href> biasa agar jeda 150 ms bisa disisipkan sebelum
 * router.push. Tombol Keluar dan tema ada di AdminHeader.
 */
const route = useRoute();
const router = useRouter();

const rootRef = ref(null);
const buttonRef = ref(null);
const sheetRef = ref(null);
const { open, close, toggle, dragY, dragging, grab } = useMenuSheet({ rootRef, buttonRef });

// Item bersub-halaman yang sedang dibuka (null = daftar utama) dan arah gerak pergantian tampilan.
const view = ref(null);
const anim = ref('stagger');
const picked = ref(null);
const recents = ref([]);

const currentPage = computed(() => findNavPage(route.path));
const recentPages = computed(() =>
  recents.value.filter((p) => p.href !== currentPage.value?.href).slice(0, 3),
);

// Indeks urut tampil dipakai sebagai jeda animasi muncul berurutan.
let order = 0;
const groups = ADMIN_MENU_GROUPS.map((group) => ({
  ...group,
  items: group.items.map((item) => ({ item, n: order++ })),
}));

const isActive = (item) => isNavActive(route.path, item.href);

watch(
  () => route.path,
  () => {
    const page = findNavPage(route.path);
    if (page) recents.value = pushRecent(recents.value, page);
    close();
  },
  { immediate: true },
);

watch(open, (isOpen) => {
  if (!isOpen) {
    picked.value = null;
    return;
  }
  view.value = null;
  anim.value = 'stagger';
  focusInside('[data-menu-tile][data-active="true"]', '[data-menu-tile]');
});

// Fokus ke elemen pertama yang cocok, urut sesuai prioritas selektor.
function focusInside(...selectors) {
  nextTick(() =>
    requestAnimationFrame(() => {
      for (const selector of selectors) {
        const el = sheetRef.value?.querySelector(selector);
        if (el) return el.focus();
      }
    }),
  );
}
const hrefOf = (to) => router.resolve(to).href;

function openItem(item) {
  anim.value = 'right';
  view.value = item;
  focusInside('[data-menu-back]');
}
function backToMenu() {
  const href = view.value?.href;
  anim.value = 'left';
  view.value = null;
  focusInside(`[data-menu-tile][data-href="${href}"]`);
}

// Ubin menyala 150 ms sebelum pindah halaman, kecuali pengguna meminta gerak dikurangi.
// Ctrl/Cmd/Shift/klik tengah dibiarkan (buka di tab baru).
async function pick(e, href) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
  e.preventDefault();
  picked.value = href;
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  await router.push(href);
  close();
}
</script>

<template>
  <div ref="rootRef" class="md:hidden">
    <div class="menu-scrim" :data-open="open" aria-hidden="true" @click="close()" />

    <section
      id="admin-menu-sheet"
      ref="sheetRef"
      class="menu-sheet fixed inset-x-3 z-50 flex flex-col rounded-xl border bg-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-menu-title"
      :data-open="open"
      :data-dragging="dragging"
      :style="dragY ? { transform: `translateY(${dragY}px)` } : undefined"
      :inert="open ? undefined : ''"
    >
      <!-- Pegangan tarik-tutup untuk jari; pengguna keyboard memakai tombol Tutup atau Escape. -->
      <div
        class="menu-grab"
        aria-hidden="true"
        @pointerdown="grab.onPointerdown"
        @pointermove="grab.onPointermove"
        @pointerup="grab.onPointerup"
        @pointercancel="grab.onPointerup"
      />

      <div class="flex items-center gap-2 px-3 pb-2">
        <Button v-if="view" variant="outline" data-menu-back @click="backToMenu">
          <ChevronLeft aria-hidden="true" />
          Menu
        </Button>
        <h2 id="admin-menu-title" class="flex-1 px-1 text-base font-bold">
          {{ view ? view.label : 'Menu' }}
        </h2>
        <Button variant="outline" size="icon" aria-label="Tutup menu" @click="close()">
          <X aria-hidden="true" />
        </Button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
        <nav aria-label="Menu admin (HP)">
          <div :key="view?.href ?? 'root'" class="menu-view" :data-anim="anim">
            <!-- Sub-halaman satu item (Soal / Produk). -->
            <ul v-if="view" class="grid gap-2">
              <li v-for="child in view.children" :key="child.href">
                <a
                  :href="hrefOf(child.href)"
                  class="menu-row"
                  :data-active="route.path === child.href"
                  :data-picked="picked === child.href"
                  :aria-current="route.path === child.href ? 'page' : undefined"
                  @click="pick($event, child.href)"
                >
                  {{ child.label }}
                </a>
              </li>
            </ul>

            <template v-else>
              <p id="admin-menu-recent" class="menu-in menu-group mt-0">Terakhir dibuka</p>
              <ul
                v-if="recentPages.length"
                aria-labelledby="admin-menu-recent"
                class="flex flex-wrap gap-2"
              >
                <li v-for="page in recentPages" :key="page.href">
                  <a
                    :href="hrefOf(page.href)"
                    class="menu-in menu-chip"
                    :data-picked="picked === page.href"
                    @click="pick($event, page.href)"
                  >
                    {{ page.label }}
                  </a>
                </li>
              </ul>
              <p v-else class="menu-in text-sm text-muted-foreground">
                Belum ada. Halaman yang Anda buka muncul di sini.
              </p>

              <template v-for="group in groups" :key="group.label">
                <p :id="`admin-menu-${group.label}`" class="menu-in menu-group">
                  {{ group.label }}
                </p>
                <ul :aria-labelledby="`admin-menu-${group.label}`" class="grid grid-cols-3 gap-2">
                  <li v-for="{ item, n } in group.items" :key="item.href" class="flex">
                    <button
                      v-if="item.children"
                      type="button"
                      class="menu-in menu-tile"
                      data-menu-tile
                      :data-href="item.href"
                      :data-active="isActive(item)"
                      :style="{ '--n': n }"
                      @click="openItem(item)"
                    >
                      <component :is="item.icon" aria-hidden="true" />
                      {{ item.label }}
                      <small>{{ item.children.length }} halaman</small>
                    </button>
                    <a
                      v-else
                      :href="hrefOf(item.href)"
                      class="menu-in menu-tile"
                      data-menu-tile
                      :data-href="item.href"
                      :data-active="isActive(item)"
                      :data-picked="picked === item.href"
                      :style="{ '--n': n }"
                      :aria-current="isActive(item) ? 'page' : undefined"
                      @click="pick($event, item.href)"
                    >
                      <component :is="item.icon" aria-hidden="true" />
                      {{ item.label }}
                    </a>
                  </li>
                </ul>
              </template>
            </template>
          </div>
        </nav>
      </div>
    </section>

    <button
      ref="buttonRef"
      type="button"
      class="menu-fab"
      :aria-label="open ? 'Tutup menu' : 'Menu'"
      aria-haspopup="dialog"
      aria-controls="admin-menu-sheet"
      :aria-expanded="open"
      @click="toggle"
    >
      <LayoutGrid class="menu-ico menu-ico-open" aria-hidden="true" />
      <X class="menu-ico menu-ico-close" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
/*
 * Gerak (hanya transform/opacity, mati di prefers-reduced-motion). Tujuan tiap gerak:
 * - sheet tumbuh dari tombol: menunjukkan asal menu dan tempat menutupnya
 * - ikon grid berputar jadi silang: status buka/tutup terbaca tanpa teks
 * - menu muncul berurutan: mata mengikuti dari atas ke bawah
 * - ubin yang dipilih menyala: konfirmasi pilihan sebelum sheet menutup
 */
.menu-scrim {
  position: fixed;
  inset: 0;
  z-index: 40;
  background: hsl(var(--foreground) / 0.4);
  opacity: 0;
  visibility: hidden;
  touch-action: none;
  transition:
    opacity var(--motion-base, 200ms) var(--motion-ease, ease-out),
    visibility 0s var(--motion-base, 200ms);
}
.menu-scrim[data-open='true'] {
  opacity: 1;
  visibility: visible;
  transition-delay: 0s;
}

.menu-sheet {
  bottom: calc(5.25rem + env(safe-area-inset-bottom));
  max-height: calc(100dvh - 9.5rem - env(safe-area-inset-bottom));
  transform-origin: calc(100% - 1.75rem) 100%;
  transform: scale(0.35) translateY(10px);
  opacity: 0;
  visibility: hidden;
  transition:
    transform 170ms ease-in,
    opacity 140ms,
    visibility 0s 170ms;
}
.menu-sheet[data-open='true'] {
  transform: none;
  opacity: 1;
  visibility: visible;
  transition:
    transform 300ms cubic-bezier(0.34, 1.32, 0.5, 1),
    opacity 140ms,
    visibility 0s;
}
.menu-sheet[data-dragging='true'] {
  transition: none;
}
.menu-grab {
  flex: none;
  display: grid;
  place-items: center;
  height: 1.5rem;
  touch-action: none;
  cursor: grab;
}
.menu-grab::before {
  content: '';
  width: 2.5rem;
  height: 0.3rem;
  border-radius: 999px;
  background: hsl(var(--border));
}

.menu-group {
  margin: 1rem 0 0.5rem;
  font-size: 0.8125rem;
  font-weight: 700;
  color: hsl(var(--muted-foreground));
}
.menu-tile {
  display: flex;
  flex: 1;
  min-height: 5.25rem;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  padding: 0.5rem 0.25rem;
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius);
  background: hsl(var(--background));
  text-align: center;
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1.2;
}
.menu-tile :deep(svg) {
  width: 1.625rem;
  height: 1.625rem;
  color: hsl(var(--primary));
}
.menu-tile small {
  font-size: 0.75rem;
  font-weight: 500;
  color: hsl(var(--muted-foreground));
}
.menu-row {
  display: flex;
  min-height: 3.25rem;
  align-items: center;
  padding: 0 1rem;
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius);
  background: hsl(var(--background));
  font-size: 0.9375rem;
  font-weight: 700;
}
.menu-chip {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  padding: 0 0.875rem;
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius);
  background: hsl(var(--background));
  font-size: 0.8125rem;
  font-weight: 700;
}
:is(.menu-tile, .menu-row, .menu-chip):hover {
  border-color: hsl(var(--primary));
}
:is(.menu-tile, .menu-row)[data-active='true'] {
  border-color: hsl(var(--primary));
  color: hsl(var(--primary));
}
:is(.menu-tile, .menu-row, .menu-chip)[data-picked='true'] {
  border-color: hsl(var(--primary));
  background: hsl(var(--primary) / 0.16);
  transform: scale(0.94);
}
:is(.menu-tile, .menu-row, .menu-chip):active {
  transform: scale(0.95);
}
:is(.menu-tile, .menu-row, .menu-chip) {
  transition:
    transform 120ms,
    border-color 120ms,
    background-color 120ms;
}

/* Tombol Menu: timbul; saat sheet terbuka tampak tertekan. */
.menu-fab {
  position: fixed;
  right: 0.75rem;
  bottom: calc(0.75rem + env(safe-area-inset-bottom));
  z-index: 50;
  display: grid;
  width: 3.5rem;
  height: 3.5rem;
  place-items: center;
  border: 1px solid hsl(var(--border));
  border-radius: 1rem;
  background: hsl(var(--background));
  color: hsl(var(--foreground));
  box-shadow: var(--nm-raised-sm);
  transition:
    transform 150ms,
    box-shadow var(--motion-base, 200ms);
}
.menu-fab:active,
.menu-fab[aria-expanded='true'] {
  box-shadow: var(--nm-inset-sm);
}
.menu-fab:active {
  transform: scale(0.9);
}
.menu-ico {
  grid-area: 1 / 1;
  width: 1.625rem;
  height: 1.625rem;
  transition:
    transform 240ms cubic-bezier(0.3, 1.3, 0.5, 1),
    opacity 160ms;
}
.menu-ico-close {
  opacity: 0;
  transform: rotate(-90deg) scale(0.4);
}
.menu-fab[aria-expanded='true'] .menu-ico-open {
  opacity: 0;
  transform: rotate(90deg) scale(0.4);
}
.menu-fab[aria-expanded='true'] .menu-ico-close {
  opacity: 1;
  transform: none;
}

/* Muncul berurutan saat dibuka; geser kanan/kiri saat masuk dan kembali dari sub-halaman. */
@keyframes menu-in {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.88);
  }
}
@keyframes menu-slide-right {
  from {
    opacity: 0;
    transform: translateX(26px);
  }
}
@keyframes menu-slide-left {
  from {
    opacity: 0;
    transform: translateX(-26px);
  }
}
.menu-sheet[data-open='true'] [data-anim='stagger'] .menu-in {
  animation: menu-in 260ms cubic-bezier(0.2, 0.85, 0.3, 1.1) backwards;
  animation-delay: calc(90ms + var(--n, 0) * 28ms);
}
.menu-sheet[data-open='true'] [data-anim='right'] {
  animation: menu-slide-right 200ms ease-out backwards;
}
.menu-sheet[data-open='true'] [data-anim='left'] {
  animation: menu-slide-left 200ms ease-out backwards;
}

@media (prefers-reduced-motion: reduce) {
  .menu-scrim,
  .menu-sheet,
  .menu-sheet[data-open='true'],
  .menu-fab,
  .menu-ico,
  :is(.menu-tile, .menu-row, .menu-chip) {
    transition: none;
  }
  .menu-sheet[data-open='true'] [data-anim='stagger'] .menu-in,
  .menu-sheet[data-open='true'] [data-anim='right'],
  .menu-sheet[data-open='true'] [data-anim='left'] {
    animation: none;
  }
}
</style>
