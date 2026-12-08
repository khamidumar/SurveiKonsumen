<script setup>
import { useQuery } from '@tanstack/vue-query';
import { computed } from 'vue';

import { getMe } from '@/api/respondent.js';
import PreviewPill from '@/components/respondent/PreviewPill.vue';
import ResumeCodeBadge from '@/components/respondent/ResumeCodeBadge.vue';

// Guard router sudah memuat ['me']; komponen hanya membaca cache.
const { data: me } = useQuery({ queryKey: ['me'], queryFn: getMe });
const firstName = computed(() => me.value?.respondent.nama.split(' ')[0] ?? '');
</script>

<template>
  <div class="min-h-dvh bg-background">
    <header
      class="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80"
    >
      <div
        class="mx-auto flex min-h-14 w-full max-w-3xl items-center justify-between gap-3 px-4 py-2"
      >
        <p class="truncate text-sm font-medium">
          Halo, <span class="text-primary">{{ firstName }}</span>
        </p>
        <ResumeCodeBadge v-if="me" :code="me.resumeCode" />
      </div>
    </header>
    <RouterView />
    <PreviewPill v-if="me?.isPreview" />
  </div>
</template>
