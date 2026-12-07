<script setup>
import { Button } from '@/components/ui/button';

const form = defineModel({ type: Object, required: true });
defineProps({
  editing: { type: Boolean, default: false },
  hasAnswers: { type: Boolean, default: false },
  saving: { type: Boolean, default: false },
});
const emit = defineEmits(['save', 'cancel', 'deactivate']);

const INPUT = 'flex h-11 w-full rounded-lg border border-input bg-background px-3';

function onActiveChange(event) {
  if (!event.target.checked) {
    event.target.checked = true;
    emit('deactivate');
    return;
  }
  form.value.isActive = true;
}

function onAttentionChange(event) {
  form.value.isAttentionCheck = event.target.checked;
  if (!event.target.checked) form.value.expectedValue = '';
}
</script>

<template>
  <div class="rounded-2xl border bg-card p-5 shadow-sm">
    <h2 class="text-lg font-semibold">{{ editing ? 'Edit soal' : 'Tambah soal' }}</h2>
    <p v-if="editing && hasAnswers" class="mt-1 text-xs text-warning">
      Soal ini sudah memiliki jawaban. Jika teks soal diubah, sistem akan membuat versi baru
      (jawaban lama tetap aman).
    </p>
    <div class="mt-4 grid gap-4">
      <label v-if="!editing" class="space-y-1 text-sm">
        <span class="font-medium">Kode soal</span>
        <input v-model="form.code" :class="INPUT" placeholder="mis. Q11" />
      </label>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Teks soal</span>
        <textarea
          v-model="form.text"
          class="min-h-24 w-full rounded-lg border border-input bg-background px-3 py-2"
          maxlength="500"
        />
      </label>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="space-y-1 text-sm">
          <span class="font-medium">Urutan</span>
          <input v-model.number="form.order" type="number" min="1" :class="INPUT" />
        </label>
        <label class="space-y-1 text-sm">
          <span class="font-medium">Nilai diharapkan (attention check)</span>
          <input
            v-model="form.expectedValue"
            type="number"
            min="1"
            max="6"
            :class="INPUT"
            :disabled="!form.isAttentionCheck"
          />
        </label>
        <label class="space-y-1 text-sm">
          <span class="font-medium">Label 1 (opsional)</span>
          <input v-model="form.label1" :class="INPUT" />
        </label>
        <label class="space-y-1 text-sm">
          <span class="font-medium">Label 6 (opsional)</span>
          <input v-model="form.label6" :class="INPUT" />
        </label>
      </div>
      <div class="flex flex-wrap gap-5 text-sm">
        <label class="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            class="h-5 w-5"
            :checked="form.isActive"
            @change="onActiveChange"
          />Aktif
        </label>
        <label class="flex min-h-11 items-center gap-2">
          <input v-model="form.isReverseCoded" type="checkbox" class="h-5 w-5" />Reverse-coded
        </label>
        <label class="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            class="h-5 w-5"
            :checked="form.isAttentionCheck"
            @change="onAttentionChange"
          />Attention check
        </label>
      </div>
      <div class="flex gap-2">
        <Button :disabled="saving" @click="emit('save')">
          {{ saving ? 'Menyimpan...' : 'Simpan' }}
        </Button>
        <Button variant="outline" @click="emit('cancel')">Batal</Button>
      </div>
    </div>
  </div>
</template>
