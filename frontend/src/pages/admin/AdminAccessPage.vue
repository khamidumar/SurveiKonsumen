<script setup>
import { UserPlus } from '@lucide/vue';
import { useQuery, useQueryClient } from '@tanstack/vue-query';
import { computed, nextTick, ref } from 'vue';
import { toast } from 'vue-sonner';

import {
  createAdmin,
  listAdmins,
  setAdminActive,
  setTempPassword,
} from '@/api/admin/admin-users.js';
import AccountTabs from '@/components/admin/auth/AccountTabs.vue';
import AdminAccountRow from '@/components/admin/auth/AdminAccountRow.vue';
import FormAlert from '@/components/admin/auth/FormAlert.vue';
import ConfirmDialog from '@/components/common/ConfirmDialog.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import ErrorState from '@/components/common/ErrorState.vue';
import AdminSkeleton from '@/components/admin/AdminSkeleton.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';

/** Daftar akun yang bisa masuk /admin; semua admin setara (PRD v1.17 FR-A-07). */
const MIN_LENGTH = 10;
const QUERY_KEY = ['admin-users'];

const queryClient = useQueryClient();
const { data, isPending, isError, refetch } = useQuery({
  queryKey: QUERY_KEY,
  queryFn: listAdmins,
});
const admins = computed(() => data.value?.admins ?? []);
const activeCount = computed(() => admins.value.filter((a) => a.isActive).length);

const { state: confirmState, confirm, settle } = useConfirmDialog();
const busyId = ref(null);

const showCreate = ref(false);
const newEmail = ref('');
const newPassword = ref('');
const createError = ref(null);
const creating = ref(false);
const emailInput = ref(null);

function errorText(err) {
  return err.code === 'NETWORK_ERROR' ? 'Terjadi kesalahan jaringan.' : err.message;
}

async function openCreate() {
  createError.value = null;
  newEmail.value = '';
  newPassword.value = '';
  showCreate.value = true;
  await nextTick();
  emailInput.value?.$el?.focus?.();
}

async function onCreate() {
  createError.value = null;
  if (newPassword.value.length < MIN_LENGTH) {
    createError.value = `Password sementara minimal ${MIN_LENGTH} karakter.`;
    return;
  }
  creating.value = true;
  try {
    const created = await createAdmin(newEmail.value, newPassword.value);
    showCreate.value = false;
    toast.success(`${created.email} sudah bisa masuk ke halaman admin.`);
    await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
  } catch (err) {
    createError.value = errorText(err);
  } finally {
    creating.value = false;
  }
}

async function onToggleActive(account) {
  if (account.isActive) {
    const ok = await confirm({
      title: `Nonaktifkan ${account.email}?`,
      description:
        'Akun ini langsung keluar dari semua perangkat dan tidak bisa masuk lagi sampai diaktifkan kembali. Riwayat aktivitasnya tetap tersimpan.',
      confirmLabel: 'Nonaktifkan',
      destructive: true,
    });
    if (!ok) return;
  }
  busyId.value = account.id;
  try {
    await setAdminActive(account.id, !account.isActive);
    toast.success(
      account.isActive ? `${account.email} dinonaktifkan.` : `${account.email} aktif lagi.`,
    );
    await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
  } catch (err) {
    toast.error(errorText(err));
  } finally {
    busyId.value = null;
  }
}

async function onSetPassword(account, password, done) {
  busyId.value = account.id;
  try {
    await setTempPassword(account.id, password);
    done(null);
    toast.success(`Password sementara ${account.email} tersimpan.`);
    await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
  } catch (err) {
    done(errorText(err));
  } finally {
    busyId.value = null;
  }
}
</script>

<template>
  <div class="space-y-6">
    <AccountTabs />

    <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div class="max-w-2xl space-y-1.5">
        <h1 class="text-2xl font-bold tracking-tight">Akses Admin</h1>
        <p class="text-sm text-muted-foreground">
          Semua akun aktif di sini bisa masuk ke halaman admin dengan hak yang sama, termasuk
          menambah dan menonaktifkan admin lain.
        </p>
      </div>
      <Button v-if="!showCreate" class="self-start md:self-auto" @click="openCreate">
        <UserPlus aria-hidden="true" />
        Tambah admin
      </Button>
    </div>

    <form
      v-if="showCreate"
      class="space-y-4 rounded-xl border bg-card p-4 md:p-6"
      aria-labelledby="create-admin-title"
      novalidate
      @submit.prevent="onCreate"
    >
      <h2 id="create-admin-title" class="text-base font-semibold">Admin baru</h2>
      <FormAlert v-if="createError">{{ createError }}</FormAlert>
      <div class="grid gap-4 md:grid-cols-2">
        <div class="space-y-2">
          <Label for="new-admin-email">Email</Label>
          <Input
            id="new-admin-email"
            ref="emailInput"
            v-model="newEmail"
            type="email"
            required
            autocomplete="off"
            placeholder="email@contoh.com"
          />
        </div>
        <div class="space-y-2">
          <Label for="new-admin-password">Password sementara</Label>
          <Input
            id="new-admin-password"
            v-model="newPassword"
            type="text"
            required
            autocomplete="off"
            spellcheck="false"
            aria-describedby="new-admin-hint"
          />
        </div>
      </div>
      <p id="new-admin-hint" class="text-sm text-muted-foreground">
        Email boleh alamat apa saja, tetapi lupa password hanya bisa dipakai kalau emailnya asli.
        Password sementara minimal {{ MIN_LENGTH }} karakter; sampaikan sendiri ke admin baru, dan
        dia wajib menggantinya saat pertama masuk.
      </p>
      <div class="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" :disabled="creating" @click="showCreate = false">
          Batal
        </Button>
        <Button type="submit" :disabled="creating">
          {{ creating ? 'Menyimpan...' : 'Simpan akun' }}
        </Button>
      </div>
    </form>

    <section aria-labelledby="admin-list-title" class="space-y-3">
      <h2 id="admin-list-title" class="text-base font-semibold">
        Daftar akun
        <span v-if="admins.length" class="font-normal text-muted-foreground">
          ({{ activeCount }} aktif dari {{ admins.length }})
        </span>
      </h2>
      <AdminSkeleton v-if="isPending" label="Memuat daftar admin..." variant="table" :rows="3" />
      <ErrorState
        v-else-if="isError && !data"
        message="Daftar admin gagal dimuat. Periksa koneksi lalu coba lagi."
        @retry="refetch()"
      />
      <EmptyState
        v-else-if="!admins.length"
        message="Belum ada akun admin. Tambahkan lewat tombol Tambah admin."
      />
      <ul v-else class="divide-y rounded-xl border bg-card" aria-live="polite">
        <AdminAccountRow
          v-for="account in admins"
          :key="account.id"
          :account="account"
          :busy="busyId === account.id"
          @toggle-active="onToggleActive(account)"
          @set-password="(password, done) => onSetPassword(account, password, done)"
        />
      </ul>
    </section>

    <ConfirmDialog :state="confirmState" @settle="settle" />
  </div>
</template>
