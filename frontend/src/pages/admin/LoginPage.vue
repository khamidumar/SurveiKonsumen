<script setup>
import { useQueryClient } from '@tanstack/vue-query';
import { ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import { login } from '@/api/admin/auth.js';
import AuthCard from '@/components/admin/auth/AuthCard.vue';
import FormAlert from '@/components/admin/auth/FormAlert.vue';
import PasswordInput from '@/components/admin/auth/PasswordInput.vue';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useImpactPress } from '@/composables/useImpactPress.js';
import { useAdminUiStore } from '@/stores/admin-ui.js';

const route = useRoute();
const router = useRouter();
const queryClient = useQueryClient();
const ui = useAdminUiStore();
const email = ref('');
const password = ref('');
const error = ref(null);
const loading = ref(false);
// Diisi ResetPasswordPage setelah password baru tersimpan.
const passwordReset = route.query.reset === '1';
// Diisi penangan 401 global saat sesi habis di tengah kerja.
const sessionExpired = route.query.sesi === 'berakhir';

// Hanya jalur di bawah /admin yang diterima, supaya tautan buatan tidak bisa membawa keluar.
function redirectTarget() {
  const target = route.query.redirect;
  const ok =
    typeof target === 'string' &&
    target.startsWith('/admin') &&
    !target.startsWith('//') &&
    !target.startsWith('/admin/login');
  return ok ? target : '/admin';
}

const ctaRef = ref(null);
const splashRef = ref(null);
// Klik mouse/sentuh dan Enter di isian sama-sama memicu klik tombol submit.
const press = useImpactPress(
  () => ctaRef.value,
  () => splashRef.value,
);

async function onSubmit() {
  error.value = null;
  loading.value = true;
  try {
    await login(email.value, password.value);
    queryClient.removeQueries({ queryKey: ['admin-session'] });
    ui.resetSidebar();
    ui.markEntry();
    await router.push(redirectTarget());
  } catch (err) {
    error.value =
      err.code === 'NETWORK_ERROR'
        ? 'Terjadi kesalahan jaringan.'
        : (err.message ?? 'Gagal masuk. Periksa kembali email dan password Anda.');
    loading.value = false;
  }
}
</script>

<template>
  <AuthCard title="Masuk ke panel admin" description="Pakai email dan password akun admin Anda.">
    <FormAlert v-if="error">{{ error }}</FormAlert>
    <FormAlert v-else-if="sessionExpired">
      Sesi admin berakhir. Masuk lagi untuk melanjutkan; Anda kembali ke halaman tadi.
    </FormAlert>
    <FormAlert v-else-if="passwordReset" tone="success">
      Password baru sudah tersimpan. Silakan masuk dengan password itu.
    </FormAlert>

    <form class="grid gap-[18px]" @submit.prevent="onSubmit">
      <div class="auth-rise grid gap-2" style="--i: 4">
        <Label for="email">Email</Label>
        <Input
          id="email"
          v-model="email"
          class="auth-input"
          type="email"
          required
          autocomplete="username"
          placeholder="email@contoh.com"
        />
      </div>
      <div class="auth-rise grid gap-2" style="--i: 5">
        <Label for="password">Password</Label>
        <PasswordInput id="password" v-model="password" required autocomplete="current-password" />
      </div>
      <div class="auth-cta-wrap auth-rise" style="--i: 6">
        <button
          ref="ctaRef"
          type="submit"
          class="auth-cta"
          :disabled="loading"
          :aria-busy="loading ? 'true' : 'false'"
          @pointerdown="press.onPointerdown"
          @pointerleave="press.onPointerleave"
          @click="press.impact"
        >
          {{ loading ? 'Memeriksa...' : 'Masuk' }}
        </button>
        <div ref="splashRef" class="auth-splash" aria-hidden="true" />
      </div>
    </form>

    <div class="auth-rise -my-2 text-center" style="--i: 7">
      <RouterLink
        to="/admin/lupa-password"
        class="auth-link inline-flex items-center rounded-md px-2 font-medium text-primary underline-offset-4 hover:underline"
      >
        Lupa password?
      </RouterLink>
    </div>
  </AuthCard>
</template>
