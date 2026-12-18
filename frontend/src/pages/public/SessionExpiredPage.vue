<script setup>
import { RouterLink } from 'vue-router';

import StampNotice from '@/components/respondent/StampNotice.vue';
import { Button } from '@/components/ui/button';
</script>

<template>
  <StampNotice mark="SESI" title="Sesi Anda berakhir">
    Sesi survei berlaku 12 jam dan sudah habis. Buka beranda: kalau sesi di perangkat ini masih
    berlaku, Anda dilanjutkan dari tahap terakhir. Kalau tidak, Anda mulai lagi dari data diri.
    <template #actions>
      <Button as-child size="lg" class="min-h-11">
        <RouterLink to="/">Ke beranda survei</RouterLink>
      </Button>
    </template>
  </StampNotice>
</template>
