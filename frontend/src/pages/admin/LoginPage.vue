<script setup>
import { useQueryClient } from '@tanstack/vue-query';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { login } from '@/api/admin/auth.js';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const router = useRouter();
const queryClient = useQueryClient();
const email = ref('');
const password = ref('');
const error = ref(null);
const loading = ref(false);

async function onSubmit() {
  error.value = null;
  loading.value = true;
  try {
    const data = await login(email.value, password.value);
    queryClient.removeQueries({ queryKey: ['admin-session'] });
    await router.push(data.mustChangePassword ? '/admin/akun' : '/admin');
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
  <div
    class="flex min-h-dvh flex-col items-center justify-center overflow-x-hidden bg-background px-4"
  >
    <div class="w-full max-w-sm space-y-6 rounded-2xl border bg-card p-6 shadow-sm">
      <div class="space-y-2 text-center">
        <h1 class="text-2xl font-bold tracking-tight">Login Admin</h1>
        <p class="text-sm text-muted-foreground">Masuk untuk mengelola survei dan data responden</p>
      </div>

      <div
        v-if="error"
        class="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
        role="alert"
      >
        {{ error }}
      </div>

      <form class="space-y-4" @submit.prevent="onSubmit">
        <div class="space-y-2">
          <Label for="email">Email</Label>
          <Input
            id="email"
            v-model="email"
            type="email"
            required
            autocomplete="username"
            placeholder="admin@survei.test"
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
        <Button type="submit" variant="neon" class="w-full" :disabled="loading">
          {{ loading ? 'Memeriksa...' : 'Masuk' }}
        </Button>
      </form>
    </div>
  </div>
</template>
