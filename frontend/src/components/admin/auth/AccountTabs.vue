<script setup>
import { RouterLink, useRoute } from 'vue-router';

import { cn } from '@/lib/utils.js';

/** Pindah antara "Password saya" dan "Akses admin" (keduanya di bawah menu Akun). */
const TABS = [
  { href: '/admin/akun', label: 'Password saya' },
  { href: '/admin/akun/akses', label: 'Akses admin' },
];
const route = useRoute();
</script>

<template>
  <nav aria-label="Bagian akun" class="flex gap-1 overflow-x-auto overflow-y-hidden border-b">
    <RouterLink
      v-for="tab in TABS"
      :key="tab.href"
      :to="tab.href"
      :aria-current="route.path === tab.href ? 'page' : undefined"
      :class="
        cn(
          '-mb-px inline-flex min-h-touch shrink-0 items-center border-b-2 px-3 text-sm transition-colors',
          route.path === tab.href
            ? 'border-primary font-semibold text-foreground'
            : 'border-transparent font-medium text-muted-foreground hover:text-foreground',
        )
      "
    >
      {{ tab.label }}
    </RouterLink>
  </nav>
</template>
