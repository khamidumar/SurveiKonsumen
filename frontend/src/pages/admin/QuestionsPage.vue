<script setup>
import { ChevronDown, ChevronUp, GripVertical, Pencil, Plus, Trash2 } from '@lucide/vue';
import { useQuery, useQueryClient } from '@tanstack/vue-query';
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';

import {
  createQuestion,
  deleteQuestion,
  listQuestions,
  reorderQuestions,
  updateQuestion,
} from '@/api/admin/questions.js';
import QuestionForm from '@/components/admin/questions/QuestionForm.vue';
import {
  emptyQuestionForm,
  formFromQuestion,
  moveItem,
  questionPayload,
} from '@/components/admin/questions/question-form.js';
import ConfirmDialog from '@/components/common/ConfirmDialog.vue';
import { Button } from '@/components/ui/button';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';

const queryClient = useQueryClient();
const {
  data,
  isPending,
  error: loadError,
} = useQuery({
  queryKey: ['admin-questions'],
  queryFn: listQuestions,
});
const { state: confirmState, confirm, settle } = useConfirmDialog();

const questions = ref([]);
watch(data, (value) => (questions.value = value?.questions ?? []), { immediate: true });
const activeRespondentCount = computed(() => data.value?.activeRespondentCount ?? 0);

const error = ref(null);
const notice = ref(null);
const showForm = ref(false);
const editingId = ref(null);
const form = ref(emptyQuestionForm(1));
const saving = ref(false);
const dragId = ref(null);

const editingHasAnswers = computed(
  () => (questions.value.find((q) => q.id === editingId.value)?.answerCount ?? 0) > 0,
);

const reload = () => queryClient.invalidateQueries({ queryKey: ['admin-questions'] });

function openCreate() {
  editingId.value = null;
  form.value = emptyQuestionForm(questions.value.length + 1);
  showForm.value = true;
  notice.value = null;
}

function openEdit(q) {
  editingId.value = q.id;
  form.value = formFromQuestion(q);
  showForm.value = true;
  notice.value = null;
}

function closeForm() {
  showForm.value = false;
  editingId.value = null;
}

async function onDeactivate() {
  const ok = await confirm({
    title: 'Nonaktifkan soal?',
    description: 'Nonaktifkan soal ini? Soal nonaktif tidak tampil ke responden.',
    confirmLabel: 'Nonaktifkan',
  });
  if (ok) form.value.isActive = false;
}

async function save() {
  saving.value = true;
  error.value = null;
  notice.value = null;
  try {
    const payload = questionPayload(form.value, { editing: Boolean(editingId.value) });
    const result = editingId.value
      ? await updateQuestion(editingId.value, payload)
      : await createQuestion(payload);
    notice.value = result.versioned
      ? 'Teks soal berubah dan soal sudah punya jawaban: versi baru dibuat, jawaban lama tetap aman.'
      : 'Soal berhasil disimpan.';
    closeForm();
    await reload();
  } catch (err) {
    error.value = err.message ?? 'Gagal menyimpan soal.';
  } finally {
    saving.value = false;
  }
}

async function remove(q) {
  const ok = await confirm({
    title: `Hapus soal ${q.code}?`,
    description:
      q.answerCount > 0
        ? `Soal ${q.code} sudah memiliki ${q.answerCount} jawaban. Soal akan dinonaktifkan (soft delete), bukan dihapus permanen. Lanjutkan?`
        : `Hapus soal ${q.code}? Tindakan ini menonaktifkan soal.`,
    confirmLabel: 'Hapus',
    destructive: true,
  });
  if (!ok) return;
  error.value = null;
  notice.value = null;
  try {
    await deleteQuestion(q.id);
    notice.value = `Soal ${q.code} dinonaktifkan.`;
    await reload();
  } catch (err) {
    error.value = err.message ?? 'Gagal menghapus soal.';
  }
}

async function persistOrder(next) {
  questions.value = next;
  try {
    await reorderQuestions(next.map((q) => q.id));
  } catch (err) {
    error.value = err.message ?? 'Gagal menyimpan urutan.';
  }
  await reload();
}

function move(index, dir) {
  const target = index + dir;
  if (target < 0 || target >= questions.value.length) return;
  persistOrder(moveItem(questions.value, index, target));
}

function onDrop(targetId) {
  const from = questions.value.findIndex((q) => q.id === dragId.value);
  const to = questions.value.findIndex((q) => q.id === targetId);
  dragId.value = null;
  if (from < 0 || to < 0 || from === to) return;
  persistOrder(moveItem(questions.value, from, to));
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold tracking-tight">Manajemen Soal</h1>
        <p class="text-sm text-muted-foreground">
          Kelola soal survei Likert 1–6, urutan, dan status aktif.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <RouterLink
          to="/admin/soal/impor"
          class="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted"
        >
          Impor Excel/CSV
        </RouterLink>
        <Button class="min-h-11" @click="openCreate"
          ><Plus class="mr-2 size-4" /> Tambah soal</Button
        >
      </div>
    </div>

    <div
      v-if="activeRespondentCount > 0"
      class="rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm text-warning"
      role="status"
    >
      Ada {{ activeRespondentCount }} responden berstatus SURVEYING/SHOPPING. Perubahan soal tidak
      dikunci, tetapi disarankan menutup survei dulu sebelum mengubah soal aktif.
    </div>

    <div
      v-if="error || loadError"
      class="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
      role="alert"
    >
      {{ error ?? loadError?.message ?? 'Gagal memuat soal.' }}
    </div>
    <div
      v-if="notice"
      class="rounded-xl border border-success/40 bg-success/10 p-3 text-sm text-success"
      role="status"
    >
      {{ notice }}
    </div>

    <QuestionForm
      v-if="showForm"
      v-model="form"
      :editing="Boolean(editingId)"
      :has-answers="editingHasAnswers"
      :saving="saving"
      @save="save"
      @cancel="closeForm"
      @deactivate="onDeactivate"
    />

    <div class="rounded-2xl border bg-card shadow-sm">
      <p v-if="isPending" class="p-6 text-sm text-muted-foreground">Memuat soal...</p>
      <p v-else-if="questions.length === 0" class="p-6 text-sm text-muted-foreground">
        Belum ada soal.
      </p>
      <ul v-else class="divide-y">
        <li
          v-for="(q, index) in questions"
          :key="q.id"
          class="flex gap-3 p-4"
          draggable="true"
          @dragstart="dragId = q.id"
          @dragover.prevent
          @drop="onDrop(q.id)"
        >
          <div class="flex flex-col items-center gap-1 pt-1 text-muted-foreground">
            <GripVertical class="size-4" aria-hidden="true" />
            <button
              type="button"
              class="rounded p-1 hover:bg-muted"
              :aria-label="`Naikkan ${q.code}`"
              :disabled="index === 0"
              @click="move(index, -1)"
            >
              <ChevronUp class="size-4" />
            </button>
            <button
              type="button"
              class="rounded p-1 hover:bg-muted"
              :aria-label="`Turunkan ${q.code}`"
              :disabled="index === questions.length - 1"
              @click="move(index, 1)"
            >
              <ChevronDown class="size-4" />
            </button>
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-mono text-xs text-muted-foreground">#{{ q.order }}</span>
              <span class="rounded bg-muted px-2 py-0.5 text-xs font-semibold">{{ q.code }}</span>
              <span class="rounded bg-muted px-2 py-0.5 text-xs">v{{ q.version }}</span>
              <span
                v-if="q.isActive"
                class="rounded bg-success/15 px-2 py-0.5 text-xs text-success"
              >
                Aktif
              </span>
              <span v-else class="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                Nonaktif
              </span>
              <span
                v-if="q.isReverseCoded"
                class="rounded bg-primary/15 px-2 py-0.5 text-xs text-primary"
              >
                Reverse
              </span>
              <span
                v-if="q.isAttentionCheck"
                class="rounded bg-warning/15 px-2 py-0.5 text-xs text-warning"
              >
                Attention ({{ q.expectedValue }})
              </span>
              <span
                v-if="q.answerCount > 0"
                class="rounded bg-info/15 px-2 py-0.5 text-xs text-info"
              >
                {{ q.answerCount }} jawaban
              </span>
            </div>
            <p class="mt-2 text-sm">{{ q.text }}</p>
          </div>
          <div class="flex shrink-0 items-start gap-1">
            <Button
              variant="ghost"
              size="icon"
              class="min-h-11 min-w-11"
              :aria-label="`Edit ${q.code}`"
              @click="openEdit(q)"
            >
              <Pencil class="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              class="min-h-11 min-w-11 text-destructive"
              :aria-label="`Hapus ${q.code}`"
              @click="remove(q)"
            >
              <Trash2 class="size-4" />
            </Button>
          </div>
        </li>
      </ul>
    </div>

    <ConfirmDialog :state="confirmState" @settle="settle" />
  </div>
</template>
