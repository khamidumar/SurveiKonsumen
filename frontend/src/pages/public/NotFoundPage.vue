<script setup>
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

import StampNotice from '@/components/respondent/StampNotice.vue';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const route = useRoute();
const isAdmin = computed(() => route.path.startsWith('/admin'));
</script>

<template>
  <Card v-if="isAdmin" class="mx-auto max-w-xl space-y-3 p-6" role="alert">
    <h1 class="text-xl font-semibold">Halaman tidak ditemukan</h1>
    <p class="text-muted-foreground">
      Alamat <span class="break-all font-mono text-sm">{{ route.path }}</span> tidak ada di panel
      admin.
    </p>
    <Button as-child class="min-h-11">
      <RouterLink to="/admin">Ke dashboard</RouterLink>
    </Button>
  </Card>

  <StampNotice v-else mark="404" title="Halaman tidak ditemukan">
    Alamat yang Anda buka tidak ada. Bisa jadi tautannya salah ketik atau sudah tidak berlaku.
    <template #actions>
      <Button as-child size="lg" class="min-h-11">
        <RouterLink to="/">Ke beranda survei</RouterLink>
      </Button>
    </template>
  </StampNotice>
</template>
