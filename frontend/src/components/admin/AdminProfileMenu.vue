<script setup>
import { CircleUser, KeyRound } from '@lucide/vue';
import { useQuery } from '@tanstack/vue-query';
import { ref } from 'vue';
import { RouterLink } from 'vue-router';

import { getSession } from '@/api/admin/auth.js';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Ikon profil di header admin. Popup menampilkan akun yang sedang dipakai (email dan peran)
 * serta jalan ke halaman Ganti Password. Data akun hanya email: semua admin berperan sama.
 */
const open = ref(false);
const {
  data: session,
  isPending,
  isError,
  refetch,
} = useQuery({
  queryKey: ['admin-session'],
  queryFn: getSession,
  staleTime: 15_000,
});
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <Button variant="ghost" size="icon" class="size-11" aria-label="Profil admin">
        <CircleUser class="size-6" aria-hidden="true" />
      </Button>
    </PopoverTrigger>
    <PopoverContent to="#admin-root" aria-label="Profil admin">
      <div class="space-y-1 p-4">
        <p class="text-xs font-medium text-muted-foreground">Masuk sebagai</p>
        <Skeleton v-if="isPending" class="h-5 w-48" />
        <p v-else-if="isError" class="text-sm">
          Email belum bisa dimuat.
          <button type="button" class="font-semibold underline" @click="refetch()">
            Coba lagi
          </button>
        </p>
        <p v-else class="break-all text-sm font-semibold" data-testid="profile-email">
          {{ session.email }}
        </p>
        <p class="text-sm text-muted-foreground">Peran: Admin</p>
      </div>
      <div class="border-t p-1">
        <RouterLink
          to="/admin/akun"
          class="flex min-h-11 items-center gap-3 rounded-sm px-3 text-sm font-medium transition-colors hover:bg-accent active:bg-accent/80"
          @click="open = false"
        >
          <KeyRound class="size-4" aria-hidden="true" />
          Ganti password
        </RouterLink>
      </div>
    </PopoverContent>
  </Popover>
</template>
