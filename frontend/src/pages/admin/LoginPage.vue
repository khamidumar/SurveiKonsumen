<script setup>
import { useQueryClient } from '@tanstack/vue-query';
import { ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import { login } from '@/api/admin/auth.js';
import AuthCard from '@/components/admin/auth/AuthCard.vue';
import FormAlert from '@/components/admin/auth/FormAlert.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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

async function onSubmit() {
  error.value = null;
  loading.value = true;
  try {
    await login(email.value, password.value);
    queryClient.removeQueries({ queryKey: ['admin-session'] });
    ui.resetSidebar();
    await router.push('/admin');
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
  <AuthCard
    title="Login Admin"
    description="Masuk untuk mengelola soal, produk, dan data responden."
  >
    <FormAlert v-if="error">{{ error }}</FormAlert>
    <FormAlert v-else-if="passwordReset" tone="success">
      Password baru sudah tersimpan. Silakan masuk dengan password itu.
    </FormAlert>

    <form class="space-y-4" @submit.prevent="onSubmit">
      <div class="space-y-2">
        <Label for="email">Email</Label>
        <Input
          id="email"
          v-model="email"
          type="email"
          required
          autocomplete="username"
          placeholder="email@contoh.com"
        />
      </div>
      <div class="space-y-2">
        <Label for="password">Password</Label>
        <Input
          id="password"
          v-model="password"
          type="password"
          required
          autocomplete="current-password"
        />
      </div>
      <Button type="submit" class="w-full" :disabled="loading">
        {{ loading ? 'Memeriksa...' : 'Masuk' }}
      </Button>
    </form>

    <div class="-my-2 text-center">
      <RouterLink
        to="/admin/lupa-password"
        class="inline-flex min-h-touch items-center rounded-md px-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        Lupa password?
      </RouterLink>
    </div>
  </AuthCard>
</template>
