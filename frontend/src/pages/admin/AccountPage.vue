<script setup>
import { useQueryClient } from '@tanstack/vue-query';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { changePassword } from '@/api/admin/auth.js';
import AccountTabs from '@/components/admin/auth/AccountTabs.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const router = useRouter();
const queryClient = useQueryClient();
const currentPassword = ref('');
const newPassword = ref('');
const error = ref(null);
const loading = ref(false);

async function onSubmit() {
  error.value = null;
  loading.value = true;
  try {
    await changePassword(currentPassword.value, newPassword.value);
    queryClient.removeQueries({ queryKey: ['admin-session'] });
    await router.push('/admin');
  } catch (err) {
    error.value = err.code === 'NETWORK_ERROR' ? 'Terjadi kesalahan jaringan.' : err.message;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="space-y-6">
    <AccountTabs />
    <div class="max-w-md space-y-6">
      <h1 class="text-2xl font-bold tracking-tight">Ganti Password</h1>
      <p class="text-sm text-muted-foreground">
        Password awal atau password sementara dari admin lain harus diganti setelah login pertama.
        Perangkat lain yang masih login dengan akun ini akan keluar.
      </p>

      <p v-if="error" class="text-sm text-destructive" role="alert">{{ error }}</p>

      <form class="space-y-4 rounded-xl border bg-card p-6" @submit.prevent="onSubmit">
        <div class="space-y-2">
          <Label for="currentPassword">Password lama</Label>
          <Input
            id="currentPassword"
            v-model="currentPassword"
            type="password"
            required
            autocomplete="current-password"
          />
        </div>
        <div class="space-y-2">
          <Label for="newPassword">Password baru</Label>
          <Input
            id="newPassword"
            v-model="newPassword"
            type="password"
            required
            minlength="10"
            autocomplete="new-password"
          />
        </div>
        <Button type="submit" :disabled="loading" class="w-full">
          {{ loading ? 'Memproses...' : 'Simpan Password Baru' }}
        </Button>
      </form>
    </div>
  </div>
</template>
