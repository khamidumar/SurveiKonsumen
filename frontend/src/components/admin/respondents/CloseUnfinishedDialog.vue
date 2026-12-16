<script setup>
import { useQueryClient } from '@tanstack/vue-query';
import { ref, watch } from 'vue';
import { toast } from 'vue-sonner';

import { closeUnfinishedRespondents } from '@/api/admin/respondents.js';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

const open = defineModel('open', { type: Boolean, required: true });
defineProps({
  count: { type: Number, required: true },
});

const queryClient = useQueryClient();
const busy = ref(false);
const error = ref(null);

watch(open, () => (error.value = null));

async function onConfirm() {
  if (busy.value) return;
  error.value = null;
  busy.value = true;
  try {
    const { closed } = await closeUnfinishedRespondents();
    toast.success(`${closed} responden dianggap selesai.`);
    for (const key of ['admin-respondents', 'admin-questions']) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
    open.value = false;
  } catch (err) {
    error.value = err.message ?? 'Gagal menyelesaikan responden.';
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AlertDialog v-model:open="open">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Anggap {{ count }} responden selesai?</AlertDialogTitle>
        <AlertDialogDescription as="div">
          <p>Mereka belum sampai checkout. Setelah ini:</p>
          <ul class="mt-2 list-disc space-y-1.5 pl-5 text-left">
            <li>Kotak kuning di halaman Soal akan hilang.</li>
            <li>
              Status mereka tetap. Mereka tetap muncul di filter "Mengisi survei" atau "Belanja",
              termasuk di Data &amp; Ekspor.
            </li>
            <li>Jawaban mereka tidak dihapus.</li>
            <li>Kalau ada yang kembali, dia tetap bisa melanjutkan.</li>
          </ul>
        </AlertDialogDescription>
      </AlertDialogHeader>
      <p v-if="error" class="text-sm text-destructive" role="alert">{{ error }}</p>
      <AlertDialogFooter>
        <AlertDialogCancel type="button">Batal</AlertDialogCancel>
        <Button type="button" :disabled="busy" @click="onConfirm">
          {{ busy ? 'Menyimpan...' : `Selesaikan ${count} responden` }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
