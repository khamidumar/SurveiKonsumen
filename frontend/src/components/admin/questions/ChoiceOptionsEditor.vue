<script setup>
import { CHOICE_LETTERS, CHOICE_MIN_OPTIONS, OPTION_TEXT_MAX } from '@survei/shared/constants.js';
import { X } from '@lucide/vue';

import { Button } from '@/components/ui/button';

import { addOption, MAX_OPTIONS, removeOption } from './question-form.js';

const form = defineModel({ type: Object, required: true });
const INPUT = 'flex h-11 w-full rounded-lg border border-input bg-background px-3';
</script>

<template>
  <fieldset class="space-y-3 rounded-xl border p-4">
    <legend class="px-1 text-sm font-medium">Opsi jawaban (pilih satu)</legend>
    <div v-for="(_, index) in form.options" :key="index" class="flex items-center gap-2">
      <label :for="`opt-${index}`" class="w-6 shrink-0 text-sm font-semibold">
        {{ CHOICE_LETTERS[index] }}
      </label>
      <input
        :id="`opt-${index}`"
        v-model="form.options[index]"
        :class="INPUT"
        :maxlength="OPTION_TEXT_MAX"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        class="min-h-11 min-w-11 shrink-0"
        :disabled="form.options.length <= CHOICE_MIN_OPTIONS"
        :aria-label="`Hapus opsi ${CHOICE_LETTERS[index]}`"
        @click="removeOption(form, index)"
      >
        <X class="size-4" aria-hidden="true" />
      </Button>
    </div>
    <Button
      v-if="form.options.length < MAX_OPTIONS"
      type="button"
      variant="outline"
      class="min-h-11"
      @click="addOption(form)"
    >
      Tambah opsi {{ CHOICE_LETTERS[form.options.length] }}
    </Button>
    <label class="block space-y-1 text-sm">
      <span class="font-medium">Opsi dengan isian teks ("lainnya")</span>
      <select v-model="form.otherOption" :class="INPUT">
        <option value="">Tidak ada</option>
        <option v-for="(_, index) in form.options" :key="index" :value="String(index + 1)">
          Opsi {{ CHOICE_LETTERS[index] }}
        </option>
      </select>
      <span class="block text-xs text-muted-foreground">
        Responden yang memilih opsi ini wajib menuliskan jawabannya (maks 200 karakter).
      </span>
    </label>
  </fieldset>
</template>
