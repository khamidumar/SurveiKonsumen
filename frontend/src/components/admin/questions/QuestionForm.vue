<script setup>
import { IMAGE_ALT_MAX, QUESTION_TYPE_LABEL, SECTION_MAX } from '@survei/shared/constants.js';

import { Button } from '@/components/ui/button';

import ChoiceOptionsEditor from './ChoiceOptionsEditor.vue';
import QuestionImageField from './QuestionImageField.vue';

const form = defineModel({ type: Object, required: true });
defineProps({
  editing: { type: Boolean, default: false },
  hasAnswers: { type: Boolean, default: false },
  saving: { type: Boolean, default: false },
  questionId: { type: String, default: null },
  imageUrl: { type: String, default: null },
});
const emit = defineEmits(['save', 'cancel', 'deactivate', 'image-changed']);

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
      Soal ini sudah memiliki jawaban. Jika teks, jenis, atau opsi soal diubah, sistem membuat versi
      baru (jawaban lama tetap aman).
    </p>
    <div class="mt-4 grid gap-4">
      <label v-if="!editing" class="space-y-1 text-sm">
        <span class="font-medium">Kode soal</span>
        <input v-model="form.code" :class="INPUT" placeholder="mis. Q11" />
      </label>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="space-y-1 text-sm">
          <span class="font-medium">Jenis soal</span>
          <select v-model="form.type" :class="INPUT">
            <option v-for="(label, value) in QUESTION_TYPE_LABEL" :key="value" :value="value">
              {{ label }}
            </option>
          </select>
        </label>
        <label class="space-y-1 text-sm">
          <span class="font-medium">Bagian (opsional)</span>
          <input
            v-model="form.section"
            :class="INPUT"
            :maxlength="SECTION_MAX"
            placeholder="mis. Bagian A: Persepsi Produk dan Harga"
          />
        </label>
      </div>
      <label class="space-y-1 text-sm">
        <span class="font-medium">Teks soal</span>
        <textarea
          v-model="form.text"
          class="min-h-24 w-full rounded-lg border border-input bg-background px-3 py-2"
          maxlength="500"
        />
      </label>
      <QuestionImageField
        :question-id="questionId"
        :image-url="imageUrl"
        :has-answers="hasAnswers"
        @changed="emit('image-changed', $event)"
      />
      <label v-if="imageUrl" class="space-y-1 text-sm">
        <span class="font-medium">Teks alternatif gambar</span>
        <input
          v-model="form.imageAlt"
          :class="INPUT"
          :maxlength="IMAGE_ALT_MAX"
          placeholder="mis. Foto etalase toko dengan label diskon 50%"
        />
        <span class="text-xs text-muted-foreground">
          Dibacakan pembaca layar. Jelaskan isi gambar yang perlu diketahui untuk menjawab.
        </span>
      </label>
      <ChoiceOptionsEditor v-if="form.type === 'CHOICE'" v-model="form" />
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="space-y-1 text-sm">
          <span class="font-medium">Urutan</span>
          <input v-model.number="form.order" type="number" min="1" :class="INPUT" />
        </label>
        <label v-if="form.type === 'LIKERT'" class="space-y-1 text-sm">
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
        <label v-if="form.type === 'LIKERT'" class="space-y-1 text-sm">
          <span class="font-medium">Label 1 (opsional)</span>
          <input v-model="form.label1" :class="INPUT" />
        </label>
        <label v-if="form.type === 'LIKERT'" class="space-y-1 text-sm">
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
        <label v-if="form.type === 'LIKERT'" class="flex min-h-11 items-center gap-2">
          <input v-model="form.isReverseCoded" type="checkbox" class="h-5 w-5" />Reverse-coded
        </label>
        <label v-if="form.type === 'LIKERT'" class="flex min-h-11 items-center gap-2">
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
