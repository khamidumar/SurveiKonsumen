<script setup>
import { Eye, EyeOff } from '@lucide/vue';
import { nextTick, ref } from 'vue';

import { Input } from '@/components/ui/input';

/**
 * Isian password dengan tombol mata: isi bisa ditampilkan agar salah ketik terlihat sebelum
 * dikirim. Nama tombol lewat teks sr-only (bukan aria-label) supaya getByLabel('Password')
 * tetap menunjuk isian, bukan tombol.
 */
const model = defineModel({ type: String, default: '' });
defineOptions({ inheritAttrs: false });
const props = defineProps({
  id: { type: String, required: true },
});

const visible = ref(false);
const inputRef = ref(null);

async function toggle() {
  visible.value = !visible.value;
  await nextTick();
  const el = inputRef.value?.$el ?? document.getElementById(props.id);
  if (!el) return;
  el.focus();
  const end = el.value.length;
  el.setSelectionRange(end, end);
}
</script>

<template>
  <div class="auth-pw">
    <Input
      :id="id"
      ref="inputRef"
      v-model="model"
      v-bind="$attrs"
      :type="visible ? 'text' : 'password'"
      class="auth-input"
    />
    <button
      type="button"
      class="auth-pw-toggle"
      :aria-controls="id"
      :aria-pressed="visible ? 'true' : 'false'"
      @click="toggle"
    >
      <span class="sr-only">{{ visible ? 'Sembunyikan password' : 'Tampilkan password' }}</span>
      <EyeOff v-if="visible" aria-hidden="true" />
      <Eye v-else aria-hidden="true" />
    </button>
  </div>
</template>
