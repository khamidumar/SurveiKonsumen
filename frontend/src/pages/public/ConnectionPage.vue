<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import StampNotice from '@/components/respondent/StampNotice.vue';
import { Button } from '@/components/ui/button';

const route = useRoute();
const router = useRouter();
const retrying = ref(false);

// Hanya jalur internal; tautan luar atau protokol-relatif ditolak.
function safeTarget(path) {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : '/';
}

async function retry() {
  retrying.value = true;
  try {
    // Guard memeriksa server lagi; bila masih gagal, rute ini tampil kembali.
    await router.replace(safeTarget(route.query.dari));
  } finally {
    retrying.value = false;
  }
}
</script>

<template>
  <StampNotice mark="OFFLINE" title="Koneksi bermasalah">
    Halaman belum bisa dimuat. Periksa sinyal atau Wi-Fi, lalu coba lagi. Jawaban yang sudah
    tersimpan tidak hilang.
    <template #actions>
      <Button size="lg" class="min-h-11" :disabled="retrying" @click="retry">
        {{ retrying ? 'Memuat...' : 'Coba lagi' }}
      </Button>
    </template>
  </StampNotice>
</template>
