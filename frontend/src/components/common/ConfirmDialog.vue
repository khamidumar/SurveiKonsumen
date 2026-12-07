<script setup>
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

const props = defineProps({ state: { type: Object, required: true } });
const emit = defineEmits(['settle']);

// Esc/klik Batal menutup dialog → false. Tombol konfirmasi tidak memakai AlertDialogAction
// karena komponen itu menutup dialog (dan memicu "batal") sebelum handler klik berjalan.
function onOpenChange(open) {
  if (!open && props.state.open) emit('settle', false);
}
</script>

<template>
  <AlertDialog :open="state.open" @update:open="onOpenChange">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{{ state.title }}</AlertDialogTitle>
        <AlertDialogDescription v-if="state.description">
          {{ state.description }}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Batal</AlertDialogCancel>
        <Button
          :variant="state.destructive ? 'destructive' : 'default'"
          @click="emit('settle', true)"
        >
          {{ state.confirmLabel }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
