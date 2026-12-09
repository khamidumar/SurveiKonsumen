<script setup>
import { formatWibDateTime } from '@survei/shared/time.js';
import { computed, ref } from 'vue';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils.js';

import FormAlert from './FormAlert.vue';

/**
 * Satu akun di halaman Akses admin. Aksi (password sementara, nonaktif/aktifkan) tidak
 * tersedia untuk akun sendiri; induk yang memanggil API lewat event.
 */
const props = defineProps({
  account: { type: Object, required: true },
  busy: { type: Boolean, default: false },
});
const emit = defineEmits(['toggle-active', 'set-password']);

const MIN_LENGTH = 10;
const showPasswordForm = ref(false);
const tempPassword = ref('');
const formError = ref(null);

const fieldId = computed(() => `temp-password-${props.account.id}`);
const meta = computed(() => {
  const a = props.account;
  const lastLogin = a.lastLoginAt
    ? `Login terakhir ${formatWibDateTime(a.lastLoginAt).slice(0, 16)} WIB`
    : 'Belum pernah login';
  const origin = a.createdByEmail ? `ditambahkan oleh ${a.createdByEmail}` : 'akun awal';
  return `${lastLogin}, ${origin}`;
});

function openForm() {
  formError.value = null;
  tempPassword.value = '';
  showPasswordForm.value = true;
}

function submitPassword() {
  if (tempPassword.value.length < MIN_LENGTH) {
    formError.value = `Password sementara minimal ${MIN_LENGTH} karakter.`;
    return;
  }
  // Induk memanggil `done(null)` bila tersimpan atau `done(pesan)` bila gagal.
  emit('set-password', tempPassword.value, (message) => {
    if (message) formError.value = message;
    else showPasswordForm.value = false;
  });
}
</script>

<template>
  <li class="space-y-4 p-4 md:px-6">
    <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div class="min-w-0 space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <p
            :class="
              cn('break-all font-medium', !account.isActive && 'text-muted-foreground line-through')
            "
          >
            {{ account.email }}
          </p>
          <Badge v-if="account.isSelf" variant="secondary">Anda</Badge>
          <Badge v-if="!account.isActive" variant="outline">Nonaktif</Badge>
          <Badge v-else-if="account.mustChangePassword" variant="outline">
            Belum ganti password
          </Badge>
        </div>
        <p class="text-xs text-muted-foreground">{{ meta }}</p>
      </div>

      <div v-if="!account.isSelf" class="flex flex-wrap gap-2">
        <Button
          v-if="account.isActive && !showPasswordForm"
          variant="outline"
          :disabled="busy"
          @click="openForm"
        >
          Atur password sementara
        </Button>
        <Button
          :variant="account.isActive ? 'ghost' : 'outline'"
          :class="account.isActive && 'text-destructive hover:text-destructive'"
          :disabled="busy"
          @click="emit('toggle-active')"
        >
          {{ account.isActive ? 'Nonaktifkan' : 'Aktifkan lagi' }}
        </Button>
      </div>
    </div>

    <form
      v-if="showPasswordForm"
      class="space-y-3 rounded-lg border bg-background p-4"
      novalidate
      @submit.prevent="submitPassword"
    >
      <FormAlert v-if="formError">{{ formError }}</FormAlert>
      <div class="space-y-2">
        <Label :for="fieldId">Password sementara untuk {{ account.email }}</Label>
        <Input
          :id="fieldId"
          v-model="tempPassword"
          type="text"
          autocomplete="off"
          spellcheck="false"
          :aria-describedby="`${fieldId}-hint`"
        />
        <p :id="`${fieldId}-hint`" class="text-xs text-muted-foreground">
          Minimal {{ MIN_LENGTH }} karakter. Sampaikan sendiri ke pemilik akun; dia wajib
          menggantinya saat masuk, dan sesi lamanya langsung berakhir.
        </p>
      </div>
      <div class="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" :disabled="busy" @click="showPasswordForm = false">
          Batal
        </Button>
        <Button type="submit" :disabled="busy">
          {{ busy ? 'Menyimpan...' : 'Simpan password' }}
        </Button>
      </div>
    </form>
  </li>
</template>
