<script setup>
import { Loader2 } from '@lucide/vue';
import { useQueryClient } from '@tanstack/vue-query';
import { normalizeResumeCode } from '@survei/shared/format.js';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { resumeSession } from '@/api/respondent.js';
import BrandLogo from '@/components/BrandLogo.vue';
import { Button } from '@/components/ui/button';

const router = useRouter();
const queryClient = useQueryClient();
const code = ref('');
const error = ref(null);
const loading = ref(false);

async function onSubmit() {
  error.value = null;
  const normalized = normalizeResumeCode(code.value);
  if (normalized.length !== 8) {
    error.value = 'Kode lanjut harus 8 karakter.';
    return;
  }
  loading.value = true;
  try {
    const data = await resumeSession(normalized);
    queryClient.removeQueries({ queryKey: ['me'] });
    await router.push(data.nextRoute ?? '/survei');
  } catch (err) {
    error.value =
      err.code === 'NETWORK_ERROR'
        ? 'Terjadi kesalahan jaringan. Coba lagi.'
        : (err.message ?? 'Kode tidak bisa diproses. Coba lagi.');
    loading.value = false;
  }
}
</script>

<template>
  <div class="stamp-page flex flex-col justify-center">
    <main class="mx-auto w-full max-w-md px-4 py-10">
      <div class="stamp-paper space-y-6">
        <BrandLogo show-name class="uppercase" />
        <div class="space-y-3">
          <h1 class="stamp-title">Masukkan kode lanjut</h1>
          <p class="text-sm text-muted-foreground">
            Masukkan kode yang Anda simpan saat mendaftar untuk melanjutkan dari perangkat ini.
          </p>
        </div>

        <form class="space-y-5" novalidate @submit.prevent="onSubmit">
          <div
            v-if="error"
            class="border-[3px] border-destructive p-3 text-sm font-semibold text-destructive"
            role="alert"
          >
            {{ error }}
          </div>

          <div class="space-y-2">
            <label for="resumeCode" class="text-[0.8125rem] font-extrabold uppercase"
              >Kode lanjut</label
            >
            <input
              id="resumeCode"
              name="resumeCode"
              type="text"
              inputmode="text"
              autocomplete="off"
              autocapitalize="characters"
              spellcheck="false"
              required
              :value="code"
              class="flex min-h-[3.25rem] w-full border-[3px] border-input bg-background px-3 py-2 font-mono text-base font-semibold tracking-widest placeholder:font-sans placeholder:font-medium placeholder:tracking-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Contoh: ABCD-EFGH"
              maxlength="9"
              aria-describedby="resumeCode-help"
              @input="code = $event.target.value.toUpperCase()"
            />
            <p id="resumeCode-help" class="text-xs text-muted-foreground">
              Kode terdiri dari 8 karakter. Tanda hubung boleh diketik atau tidak.
            </p>
          </div>

          <Button
            type="submit"
            size="lg"
            class="min-h-11 w-full"
            :disabled="loading || code.trim().length === 0"
          >
            <template v-if="loading">
              <Loader2 class="mr-2 size-4 animate-spin" />
              Memeriksa...
            </template>
            <template v-else>Lanjutkan</template>
          </Button>
        </form>
      </div>
    </main>
  </div>
</template>
