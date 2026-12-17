<script setup>
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import { resetPassword, verifyResetToken } from '@/api/admin/auth.js';
import AuthCard from '@/components/admin/auth/AuthCard.vue';
import FormAlert from '@/components/admin/auth/FormAlert.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/**
 * Halaman dari link email. Token dipindah dari URL ke sessionStorage lalu URL dibersihkan,
 * agar token tidak tertinggal di riwayat browser tetapi halaman tetap bisa dimuat ulang.
 */
const STORAGE_KEY = 'admin-reset-token';
const MIN_LENGTH = 10;

const route = useRoute();
const router = useRouter();
const token = ref('');
const status = ref('checking'); // checking | invalid | ready
const invalidMessage = ref('');
const accountEmail = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const error = ref(null);
const saving = ref(false);

const title = computed(() =>
  status.value === 'invalid' ? 'Link tidak berlaku' : 'Buat password baru',
);

function readToken() {
  const fromUrl = typeof route.query.token === 'string' ? route.query.token : '';
  if (fromUrl) {
    sessionStorage.setItem(STORAGE_KEY, fromUrl);
    router.replace({ path: route.path });
    return fromUrl;
  }
  return sessionStorage.getItem(STORAGE_KEY) ?? '';
}

function markInvalid(message) {
  sessionStorage.removeItem(STORAGE_KEY);
  invalidMessage.value = message;
  status.value = 'invalid';
}

onMounted(async () => {
  token.value = readToken();
  if (!token.value) {
    markInvalid('Link ini tidak lengkap. Buka lagi link dari email, atau minta link baru.');
    return;
  }
  try {
    const data = await verifyResetToken(token.value);
    accountEmail.value = data.email;
    status.value = 'ready';
  } catch (err) {
    if (err.code === 'NETWORK_ERROR') {
      markInvalid('Terjadi kesalahan jaringan. Muat ulang halaman ini untuk mencoba lagi.');
      sessionStorage.setItem(STORAGE_KEY, token.value);
    } else {
      markInvalid(err.message);
    }
  }
});

async function onSubmit() {
  error.value = null;
  if (newPassword.value.length < MIN_LENGTH) {
    error.value = `Password minimal ${MIN_LENGTH} karakter.`;
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    error.value = 'Kedua password belum sama. Ketik ulang password yang sama.';
    return;
  }
  saving.value = true;
  try {
    await resetPassword(token.value, newPassword.value);
    sessionStorage.removeItem(STORAGE_KEY);
    await router.replace({ path: '/admin/login', query: { reset: '1' } });
  } catch (err) {
    if (err.code === 'INVALID_TOKEN') markInvalid(err.message);
    else error.value = err.code === 'NETWORK_ERROR' ? 'Terjadi kesalahan jaringan.' : err.message;
    saving.value = false;
  }
}
</script>

<template>
  <AuthCard :title="title">
    <p v-if="status === 'checking'" class="text-sm text-muted-foreground" role="status">
      Memeriksa link...
    </p>

    <template v-else-if="status === 'invalid'">
      <FormAlert>{{ invalidMessage }}</FormAlert>
      <Button as-child class="auth-cta">
        <RouterLink to="/admin/lupa-password">Minta link baru</RouterLink>
      </Button>
    </template>

    <template v-else>
      <p class="text-sm text-muted-foreground">
        Untuk akun <span class="font-medium text-foreground">{{ accountEmail }}</span>. Setelah
        disimpan, semua perangkat yang masih login dengan akun ini akan keluar.
      </p>
      <FormAlert v-if="error">{{ error }}</FormAlert>
      <form class="space-y-4" novalidate @submit.prevent="onSubmit">
        <!-- Kolom email tersembunyi membantu pengelola password menyimpan pasangan yang benar. -->
        <input type="email" :value="accountEmail" autocomplete="username" hidden readonly />
        <div class="space-y-2">
          <Label for="newPassword">Password baru</Label>
          <Input
            id="newPassword"
            v-model="newPassword"
            class="auth-input"
            type="password"
            required
            :minlength="MIN_LENGTH"
            autocomplete="new-password"
            aria-describedby="newPasswordHint"
          />
          <p id="newPasswordHint" class="text-xs text-muted-foreground">
            Minimal {{ MIN_LENGTH }} karakter.
          </p>
        </div>
        <div class="space-y-2">
          <Label for="confirmPassword">Ulangi password baru</Label>
          <Input
            id="confirmPassword"
            v-model="confirmPassword"
            class="auth-input"
            type="password"
            required
            autocomplete="new-password"
          />
        </div>
        <Button type="submit" class="auth-cta" :disabled="saving">
          {{ saving ? 'Menyimpan...' : 'Simpan password baru' }}
        </Button>
      </form>
    </template>
  </AuthCard>
</template>
