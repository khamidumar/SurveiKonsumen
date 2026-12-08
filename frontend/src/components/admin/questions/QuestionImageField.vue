<script setup>
import { ref } from 'vue';

import { removeQuestionImage, uploadQuestionImage } from '@/api/admin/questions.js';
import { Button } from '@/components/ui/button';

const props = defineProps({
  /** null saat soal belum disimpan: gambar hanya bisa diunggah ke soal yang sudah ada. */
  questionId: { type: String, default: null },
  imageUrl: { type: String, default: null },
  hasAnswers: { type: Boolean, default: false },
});
/** `changed` membawa `{ question, versioned }` dari server. */
const emit = defineEmits(['changed']);

const busy = ref(false);
const error = ref(null);

async function run(action) {
  busy.value = true;
  error.value = null;
  try {
    emit('changed', await action());
  } catch (err) {
    error.value = err.message ?? 'Gagal memproses gambar.';
  } finally {
    busy.value = false;
  }
}

function onFile(event) {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (file) run(() => uploadQuestionImage(props.questionId, file));
}
</script>

<template>
  <fieldset class="space-y-2 text-sm">
    <legend class="font-medium">Gambar soal (opsional)</legend>
    <p v-if="!questionId" class="text-xs text-muted-foreground">
      Simpan soal dulu, lalu buka lagi untuk mengunggah gambar.
    </p>
    <template v-else>
      <div v-if="imageUrl" class="flex flex-wrap items-end gap-3">
        <img
          :src="imageUrl"
          alt="Gambar soal saat ini"
          class="h-24 w-32 rounded-lg border bg-muted object-contain"
        />
        <Button
          variant="outline"
          size="sm"
          :disabled="busy"
          @click="run(() => removeQuestionImage(questionId))"
        >
          Lepas gambar
        </Button>
      </div>
      <label for="question-image" class="block text-xs text-muted-foreground">
        {{ imageUrl ? 'Ganti gambar' : 'Unggah gambar' }} (jpg/png/webp, maks 2 MB)
      </label>
      <input
        id="question-image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
        :disabled="busy"
        @change="onFile"
      />
      <p v-if="hasAnswers" class="text-xs text-warning">
        Soal ini sudah berjawaban: mengganti atau melepas gambar langsung membuat versi baru.
      </p>
      <p v-if="busy" class="text-xs text-muted-foreground" aria-live="polite">
        Memproses gambar...
      </p>
      <p v-if="error" class="text-xs text-destructive" role="alert">{{ error }}</p>
    </template>
  </fieldset>
</template>
