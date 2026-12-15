<script setup>
import { useQuery } from '@tanstack/vue-query';
import { computed } from 'vue';
import { useRoute } from 'vue-router';

import { getMe } from '@/api/respondent.js';
import BrandLogo from '@/components/BrandLogo.vue';
import PreviewPill from '@/components/respondent/PreviewPill.vue';
import ResumeCodeBadge from '@/components/respondent/ResumeCodeBadge.vue';
import StepRail from '@/components/respondent/StepRail.vue';

/** Tahap dan lebar konten per halaman; header memakai lebar yang sama agar sejajar. */
const PAGE = {
  '/petunjuk': { step: 2, width: 'max-w-2xl' },
  '/survei': { step: 2, width: 'max-w-2xl' },
  '/simulasi': { step: 3, width: 'max-w-2xl' },
  '/belanja': { step: 3, width: 'max-w-6xl' },
  '/selesai': { step: 4, width: 'max-w-lg' },
};

const route = useRoute();
// Guard router sudah memuat ['me']; komponen hanya membaca cache.
const { data: me } = useQuery({ queryKey: ['me'], queryFn: getMe });
const page = computed(() => PAGE[route.path] ?? PAGE['/survei']);
</script>

<template>
  <div class="min-h-dvh bg-surface">
    <!-- Tinggi tetap 56 px (h-14): bilah progres survei menempel tepat di bawahnya (top-14). -->
    <header class="sticky top-0 z-30 h-14 border-b bg-background">
      <div
        :class="[
          'mx-auto flex h-full w-full items-center justify-between gap-3 px-4 sm:px-6',
          page.width,
        ]"
      >
        <div class="flex min-w-0 items-center gap-2.5">
          <BrandLogo img-class="size-7" />
          <StepRail :current="page.step" />
        </div>
        <ResumeCodeBadge v-if="me && page.step < 4" :code="me.resumeCode" />
      </div>
    </header>
    <RouterView />
    <PreviewPill v-if="me?.isPreview" />
  </div>
</template>
