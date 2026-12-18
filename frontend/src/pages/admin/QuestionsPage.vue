<script setup>
import AdminSkeleton from '@/components/admin/AdminSkeleton.vue';
import { ChevronDown, ChevronUp, GripVertical, Pencil, Plus, Trash2 } from '@lucide/vue';
import { useQuery, useQueryClient } from '@tanstack/vue-query';
import { computed, nextTick, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { vReveal } from '@/directives/reveal.js';

import {
  createQuestion,
  deleteQuestion,
  listQuestions,
  reorderQuestions,
  updateQuestion,
} from '@/api/admin/questions.js';
import QuestionPager from '@/components/admin/questions/QuestionPager.vue';
import QuestionForm from '@/components/admin/questions/QuestionForm.vue';
import QuestionSummary from '@/components/admin/questions/QuestionSummary.vue';
import {
  choiceError,
  emptyQuestionForm,
  formFromQuestion,
  moveItem,
  questionPayload,
} from '@/components/admin/questions/question-form.js';
import ConfirmDialog from '@/components/common/ConfirmDialog.vue';
import ErrorState from '@/components/common/ErrorState.vue';
import { Button } from '@/components/ui/button';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';
import { paginate } from '@/lib/paginate.js';

const QUESTIONS_PAGE_SIZE = 20;

const queryClient = useQueryClient();
const {
  data,
  isPending,
  error: loadError,
  refetch,
} = useQuery({
  queryKey: ['admin-questions'],
  queryFn: listQuestions,
});
const { state: confirmState, confirm, settle } = useConfirmDialog();

const questions = ref([]);
watch(data, (value) => (questions.value = value?.questions ?? []), { immediate: true });
const page = ref(1);
// Daftar lengkap tetap di `questions` (urutan dikirim utuh ke server); hanya tampilan yang dipecah.
const pager = computed(() => paginate(questions.value, page.value, QUESTIONS_PAGE_SIZE));
const listTop = ref(null);
async function goToPage(next) {
  page.value = next;
  await nextTick();
  listTop.value?.scrollIntoView({ block: 'start' });
}
const activeRespondentCount = computed(() => data.value?.activeRespondentCount ?? 0);

const error = ref(null);
const notice = ref(null);
const showForm = ref(false);
const editingId = ref(null);
const form = ref(emptyQuestionForm(1));
const saving = ref(false);
const dragId = ref(null);
const editingImageUrl = ref(null);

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
  editingImageUrl.value = q.imageUrl ?? null;
  form.value = formFromQuestion(q);
  showForm.value = true;
  notice.value = null;
}

function closeForm() {
  showForm.value = false;
  editingId.value = null;
}

/** Gambar diproses langsung oleh server; soal berjawaban berpindah ke versi barunya. */
async function onImageChanged({ question, versioned }) {
  editingId.value = question.id;
  editingImageUrl.value = question.imageUrl;
  error.value = null;
  notice.value = versioned
    ? 'Gambar diperbarui sebagai versi baru soal; jawaban lama tetap memakai versi sebelumnya.'
    : 'Gambar soal diperbarui.';
  await reload();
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
  error.value = choiceError(form.value);
  notice.value = null;
  if (error.value) return;
  saving.value = true;
  try {
    const payload = questionPayload(form.value, { editing: Boolean(editingId.value) });
    const result = editingId.value
      ? await updateQuestion(editingId.value, payload)
      : await createQuestion(payload);
    notice.value = result.versioned
      ? 'Isi soal berubah dan soal sudah punya jawaban: versi baru dibuat, jawaban lama tetap aman.'
      : 'Soal berhasil disimpan.';
    const created = !editingId.value;
    closeForm();
    await reload();
    // Soal baru ada di urutan terakhir: buka halaman terakhir agar langsung terlihat.
    if (created) page.value = paginate(questions.value, Infinity, QUESTIONS_PAGE_SIZE).page;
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

/** `localIndex` = posisi di halaman; diubah ke posisi global agar soal yang benar ikut pindah. */
function move(localIndex, dir) {
  const index = pager.value.offset + localIndex;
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
        <p class="max-w-3xl text-sm text-muted-foreground">
          Kelola soal skala Likert 1–6 dan pilihan ganda, bagian, urutan, dan status aktif.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <RouterLink
          to="/admin/soal/impor"
          class="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted"
        >
          Impor Excel/CSV
        </RouterLink>
        <RouterLink
          to="/admin/soal/gambar-massal"
          class="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted"
        >
          Unggah gambar massal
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
      {{ activeRespondentCount }} orang masih mengisi survei. Soal tetap bisa diedit. Mereka akan
      tetap mengisi soal versi lama, versi baru muncul untuk responden berikutnya.
    </div>

    <div
      v-if="error"
      class="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
      role="alert"
    >
      {{ error }}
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
      :question-id="editingId"
      :image-url="editingImageUrl"
      @save="save"
      @cancel="closeForm"
      @deactivate="onDeactivate"
      @image-changed="onImageChanged"
    />

    <div ref="listTop" v-reveal class="scroll-mt-20 rounded-xl border bg-card">
      <AdminSkeleton v-if="isPending" label="Memuat soal..." variant="table" :rows="6" />
      <ErrorState
        v-else-if="loadError && !data"
        class="p-6 text-sm"
        title="Daftar soal belum bisa dimuat"
        :message="loadError.message ?? 'Server tidak menjawab.'"
        @retry="refetch()"
      />
      <p v-else-if="questions.length === 0" class="p-6 text-sm text-muted-foreground">
        Belum ada soal.
      </p>
      <ul v-else class="divide-y">
        <li
          v-for="(q, index) in pager.items"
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
              class="grid min-h-11 min-w-11 place-items-center rounded hover:bg-muted"
              :aria-label="`Naikkan ${q.code}`"
              :disabled="pager.offset + index === 0"
              @click="move(index, -1)"
            >
              <ChevronUp class="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="grid min-h-11 min-w-11 place-items-center rounded hover:bg-muted"
              :aria-label="`Turunkan ${q.code}`"
              :disabled="pager.offset + index === questions.length - 1"
              @click="move(index, 1)"
            >
              <ChevronDown class="size-4" aria-hidden="true" />
            </button>
          </div>
          <QuestionSummary :q="q" />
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

    <QuestionPager :pager="pager" @go="goToPage" />

    <ConfirmDialog :state="confirmState" @settle="settle" />
  </div>
</template>
