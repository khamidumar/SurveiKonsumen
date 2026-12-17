<script setup>
// Font dan gaya halaman tanpa sesi hanya dimuat di sini (chunk halaman login/lupa/reset).
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@/styles/auth-theme.css';

/**
 * Bingkai halaman admin tanpa sesi (login, lupa password, reset password): panel merek
 * hitam tinta + kartu form. Elemen masuk bergilir (`auth-rise`, --i) saat halaman dibuka;
 * slot meneruskan indeks lewat kelas yang sama mulai dari `firstSlotIndex`.
 */
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
});
</script>

<template>
  <div class="auth-shell">
    <section class="auth-brand" aria-label="Survei Konsumen">
      <span class="auth-brand-mark auth-rise inline-flex items-center gap-3 font-bold">
        <img src="/logo.png" width="159" height="159" alt="" />
        <span>Survei Konsumen</span>
      </span>
      <div class="grid gap-[22px]">
        <p class="auth-title" aria-hidden="true">
          <span class="auth-rise" style="--i: 1">Survei</span>
          <span class="auth-accent auth-rise" style="--i: 2">Konsumen</span>
        </p>
        <hr class="auth-perforation auth-rise" style="--i: 3" />
        <p class="auth-copy auth-rise" style="--i: 4">
          Penelitian perilaku belanja di marketplace. Dari sini tim peneliti mengatur soal, katalog
          produk, dan data responden.
        </p>
      </div>
      <p class="auth-foot auth-rise m-0" style="--i: 5">
        Halaman ini hanya untuk akun admin yang sudah terdaftar.
      </p>
    </section>

    <div class="auth-panel">
      <div class="auth-card">
        <div class="auth-rise" style="--i: 2">
          <h1>{{ title }}</h1>
          <p v-if="description" class="auth-lede">{{ description }}</p>
        </div>
        <hr class="auth-perforation auth-rise" style="--i: 3" />
        <div class="space-y-6">
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>
