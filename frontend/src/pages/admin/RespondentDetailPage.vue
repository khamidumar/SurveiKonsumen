<script setup>
import { useQuery } from '@tanstack/vue-query';
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { vReveal } from '@/directives/reveal.js';

import { getRespondent, respondentExportUrl } from '@/api/admin/respondents.js';
import DeleteRespondentsDialog from '@/components/admin/respondents/DeleteRespondentsDialog.vue';
import RespondentAnswers from '@/components/admin/respondents/RespondentAnswers.vue';
import RespondentCartOrder from '@/components/admin/respondents/RespondentCartOrder.vue';
import RespondentCatalog from '@/components/admin/respondents/RespondentCatalog.vue';
import RespondentProfile from '@/components/admin/respondents/RespondentProfile.vue';
import RespondentSummary from '@/components/admin/respondents/RespondentSummary.vue';
import RespondentTimeline from '@/components/admin/respondents/RespondentTimeline.vue';
import { STATUS_CLASS, STATUS_LABEL } from '@/components/admin/respondents/respondent-format.js';
import AdminSkeleton from '@/components/admin/AdminSkeleton.vue';
import { Button, buttonVariants } from '@/components/ui/button';

const route = useRoute();
const router = useRouter();
const deleteOpen = ref(false);
const id = computed(() => String(route.params.id));
const { data, isPending, error } = useQuery({
  queryKey: computed(() => ['admin-respondent', id.value]),
  queryFn: () => getRespondent(id.value),
  retry: false,
});
const BACK =
  'inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted';
</script>

<template>
  <AdminSkeleton v-if="isPending" label="Memuat detail responden..." variant="panel" :rows="6" />
  <div v-else-if="!data || error?.status === 404" class="space-y-4">
    <div
      class="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
      role="alert"
    >
      {{ error?.message ?? 'Responden tidak ditemukan.' }}
    </div>
    <RouterLink to="/admin/responden" class="text-sm underline">
      Kembali ke daftar responden
    </RouterLink>
  </div>
  <div v-else class="space-y-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="text-xs font-medium text-muted-foreground">{{ data.respondent.idResponden }}</p>
        <h1 class="break-words text-2xl font-bold tracking-tight">{{ data.respondent.nama }}</h1>
        <div class="mt-1 flex flex-wrap items-center gap-2 text-sm">
          <span class="rounded px-2 py-0.5" :class="STATUS_CLASS[data.respondent.status]">
            {{ STATUS_LABEL[data.respondent.status] }}
          </span>
          <span
            v-if="data.respondent.isPreview"
            class="rounded bg-info/15 px-2 py-0.5 text-xs text-info"
          >
            Pratinjau
          </span>
          <span
            v-if="data.respondent.dupFlag"
            class="rounded bg-destructive/15 px-2 py-0.5 text-xs text-destructive"
          >
            Duplikat
          </span>
          <span
            v-if="data.respondent.attentionPassed === false"
            class="rounded bg-destructive/15 px-2 py-0.5 text-xs text-destructive"
          >
            Gagal attention check
          </span>
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <a
          :href="respondentExportUrl(data.respondent.id)"
          :class="buttonVariants({ variant: 'outline' })"
          download
          data-testid="respondent-export"
        >
          Ekspor rangkuman
        </a>
        <Button variant="outline" class="min-h-11 text-destructive" @click="deleteOpen = true">
          Hapus responden ini
        </Button>
        <RouterLink to="/admin/responden" :class="BACK">Kembali</RouterLink>
      </div>
    </div>

    <RespondentSummary :respondent="data.respondent" />
    <RespondentProfile v-reveal :profile="data.profile" :answers="data.answers" />
    <RespondentAnswers v-reveal :answers="data.answers" />
    <RespondentCatalog v-reveal :catalog="data.catalog" />
    <RespondentCartOrder v-reveal :cart="data.cart" :order="data.order" />
    <RespondentTimeline v-reveal :events="data.events" />
    <DeleteRespondentsDialog
      v-model:open="deleteOpen"
      :targets="[{ id: data.respondent.id, label: data.respondent.idResponden }]"
      @deleted="router.push('/admin/responden')"
    />
  </div>
</template>
