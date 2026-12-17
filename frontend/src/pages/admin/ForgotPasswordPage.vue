<script setup>
import { ref } from 'vue';
import { RouterLink } from 'vue-router';

import { forgotPassword } from '@/api/admin/auth.js';
import AuthCard from '@/components/admin/auth/AuthCard.vue';
import FormAlert from '@/components/admin/auth/FormAlert.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const email = ref('');
const error = ref(null);
const loading = ref(false);
const sent = ref(false);

async function onSubmit() {
  error.value = null;
  loading.value = true;
  try {
    await forgotPassword(email.value);
    sent.value = true;
  } catch (err) {
    error.value = err.code === 'NETWORK_ERROR' ? 'Terjadi kesalahan jaringan.' : err.message;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthCard
    title="Lupa password"
    description="Tulis email akun admin Anda. Kami kirim link untuk membuat password baru."
  >
    <template v-if="sent">
      <!-- Pesan sama untuk email terdaftar maupun tidak, agar daftar akun tidak bocor. -->
      <FormAlert tone="success">
        Kalau {{ email }} terdaftar sebagai admin, link untuk membuat password baru sudah dikirim ke
        sana. Cek juga folder spam. Link berlaku 30 menit.
      </FormAlert>
      <p class="text-sm text-muted-foreground">
        Email akun Anda bukan alamat asli? Link tidak akan sampai. Minta admin lain mengatur
        password sementara di menu Akun, bagian Akses admin.
      </p>
    </template>

    <template v-else>
      <FormAlert v-if="error">{{ error }}</FormAlert>
      <form class="space-y-4" @submit.prevent="onSubmit">
        <div class="space-y-2">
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
        <Button type="submit" class="auth-cta" :disabled="loading">
          {{ loading ? 'Mengirim...' : 'Kirim link reset' }}
        </Button>
      </form>
    </template>

    <div class="-my-2 text-center">
      <RouterLink
        to="/admin/login"
        class="auth-link inline-flex items-center rounded-md px-2 font-medium text-primary underline-offset-4 hover:underline"
      >
        Kembali ke login
      </RouterLink>
    </div>
  </AuthCard>
</template>
