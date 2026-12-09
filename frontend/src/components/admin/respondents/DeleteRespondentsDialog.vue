<script setup>
import { useQueryClient } from '@tanstack/vue-query';
import { computed, ref, watch } from 'vue';
import { toast } from 'vue-sonner';

import { deleteRespondents } from '@/api/admin/respondents.js';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const open = defineModel('open', { type: Boolean, required: true });
const props = defineProps({
  /** [{ id, label }]: label = ID responden (R-00001), tanpa nama. */
  targets: { type: Array, required: true },
});
const emit = defineEmits(['deleted']);

const queryClient = useQueryClient();
const confirmation = ref('');
const password = ref('');
const busy = ref(false);
const error = ref(null);

const canDelete = computed(
  () => !busy.value && confirmation.value === 'HAPUS' && password.value.length > 0,
);
const labels = computed(() => props.targets.map((t) => t.label).join(', '));

watch(open, (isOpen) => {
  if (isOpen) return;
  confirmation.value = '';
  password.value = '';
  error.value = null;
});

async function onDelete() {
  if (!canDelete.value) return;
  error.value = null;
  busy.value = true;
  try {
    const { deleted } = await deleteRespondents({
      ids: props.targets.map((t) => t.id),
      password: password.value,
    });
    toast.success(`${deleted.respondents} responden dihapus.`);
    for (const key of [
      'admin-respondents',
      'admin-stats',
      'admin-stats-shopping',
      'admin-stats-profile',
    ]) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
    open.value = false;
    emit('deleted', deleted);
  } catch (err) {
    error.value = err.message ?? 'Gagal menghapus responden.';
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AlertDialog v-model:open="open">
    <AlertDialogContent>
      <form class="space-y-4" @submit.prevent="onDelete">
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus {{ targets.length }} responden?</AlertDialogTitle>
          <AlertDialogDescription>
            Jawaban, katalog, keranjang, order, dan log perilaku responden ini ikut terhapus
            permanen dan tidak bisa dikembalikan. Yang dihapus: {{ labels }}.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div class="space-y-2">
          <Label for="deleteConfirmation">
            Ketik <span class="font-mono">HAPUS</span> untuk konfirmasi
          </Label>
          <Input
            id="deleteConfirmation"
            v-model="confirmation"
            placeholder="HAPUS"
            autocomplete="off"
          />
        </div>
        <div class="space-y-2">
          <Label for="deletePassword">Password admin</Label>
          <Input
            id="deletePassword"
            v-model="password"
            type="password"
            autocomplete="current-password"
          />
        </div>
        <p v-if="error" class="text-sm text-destructive" role="alert">{{ error }}</p>
        <AlertDialogFooter>
          <AlertDialogCancel type="button">Batal</AlertDialogCancel>
          <Button type="submit" variant="destructive" :disabled="!canDelete">
            {{ busy ? 'Menghapus...' : 'Hapus permanen' }}
          </Button>
        </AlertDialogFooter>
      </form>
    </AlertDialogContent>
  </AlertDialog>
</template>
