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
  <div class="flex min-h-dvh flex-col items-center justify-center overflow-x-hidden px-4 py-10">
    <div class="w-full max-w-sm">
      <p class="mb-6 text-base font-bold tracking-tight">Survei Konsumen</p>
      <div class="space-y-6 rounded-xl border bg-card p-6">
        <div class="space-y-1.5">
          <h1>Login Admin</h1>
          <p class="text-sm text-muted-foreground">
            Masuk untuk mengelola soal, produk, dan data responden.
          </p>
        </div>

        <div
          v-if="error"
          class="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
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
      </div>
    </div>
  </div>
</template>
