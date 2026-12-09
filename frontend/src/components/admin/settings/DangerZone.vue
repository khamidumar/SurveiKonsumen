<script setup>
import { useQueryClient } from '@tanstack/vue-query';
import { computed, ref } from 'vue';

import { purgeRespondents } from '@/api/admin/respondents.js';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const queryClient = useQueryClient();
const confirmation = ref('');
const password = ref('');
const purging = ref(false);
const error = ref(null);
const success = ref(null);

const canPurge = computed(
  () => !purging.value && confirmation.value === 'HAPUS' && password.value.length > 0,
);

async function onPurge() {
  error.value = null;
  success.value = null;
  purging.value = true;
  try {
    const { deleted } = await purgeRespondents(password.value);
    confirmation.value = '';
    password.value = '';
    success.value =
      `Data uji coba dihapus. Responden: ${deleted.respondents}, ` +
      `jawaban: ${deleted.answers}, event: ${deleted.behaviorEvents}.`;
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    queryClient.invalidateQueries({ queryKey: ['admin-stats-shopping'] });
    queryClient.invalidateQueries({ queryKey: ['admin-respondents'] });
  } catch (err) {
    error.value = err.message ?? 'Gagal menghapus data uji coba.';
  } finally {
    purging.value = false;
  }
}
</script>

<template>
  <section
    class="rounded-xl border border-destructive/30 bg-card p-6"
    aria-labelledby="danger-zone-title"
  >
    <h2 id="danger-zone-title" class="text-lg font-semibold text-destructive">Zona bahaya</h2>
    <p class="mt-2 max-w-3xl text-sm text-muted-foreground">
      Hapus semua data uji coba (responden, jawaban, katalog, keranjang, order, event). Soal,
      produk, pengaturan, dan akun admin tidak akan dihapus. Untuk menghapus responden tertentu
      saja, centang barisnya di halaman Data Responden.
    </p>

    <p v-if="error" class="mt-4 text-sm text-destructive" role="alert">{{ error }}</p>
    <p v-if="success" class="mt-4 text-sm text-success" role="status">{{ success }}</p>

    <form class="mt-4 space-y-4" @submit.prevent="canPurge && onPurge()">
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="space-y-2">
          <Label for="purgeConfirmation">
            Ketik <span class="font-mono">HAPUS</span> untuk konfirmasi
          </Label>
          <Input
            id="purgeConfirmation"
            v-model="confirmation"
            placeholder="HAPUS"
            autocomplete="off"
          />
        </div>
        <div class="space-y-2">
          <Label for="purgePassword">Password admin</Label>
          <Input
            id="purgePassword"
            v-model="password"
            type="password"
            autocomplete="current-password"
          />
        </div>
      </div>
      <Button type="submit" variant="destructive" :disabled="!canPurge">
        {{ purging ? 'Menghapus...' : 'Hapus data uji coba' }}
      </Button>
    </form>
  </section>
</template>
