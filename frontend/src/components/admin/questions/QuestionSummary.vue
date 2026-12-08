<script setup>
import { CHOICE_LETTERS, QUESTION_TYPE_LABEL } from '@survei/shared/constants.js';

defineProps({ q: { type: Object, required: true } });
</script>

<template>
  <div class="min-w-0 flex-1">
    <div class="flex flex-wrap items-center gap-2">
      <span class="font-mono text-xs text-muted-foreground">#{{ q.order }}</span>
      <span class="rounded bg-muted px-2 py-0.5 text-xs font-semibold">{{ q.code }}</span>
      <span class="rounded bg-muted px-2 py-0.5 text-xs">v{{ q.version }}</span>
      <span class="rounded border px-2 py-0.5 text-xs">
        {{ QUESTION_TYPE_LABEL[q.type] ?? 'Skala Likert' }}
      </span>
      <span v-if="q.isActive" class="rounded bg-success/15 px-2 py-0.5 text-xs text-success">
        Aktif
      </span>
      <span v-else class="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
        Nonaktif
      </span>
      <span v-if="q.isReverseCoded" class="rounded bg-primary/15 px-2 py-0.5 text-xs text-primary">
        Reverse
      </span>
      <span
        v-if="q.isAttentionCheck"
        class="rounded bg-warning/15 px-2 py-0.5 text-xs text-warning"
      >
        Attention ({{ q.expectedValue }})
      </span>
      <span v-if="q.answerCount > 0" class="rounded bg-info/15 px-2 py-0.5 text-xs text-info">
        {{ q.answerCount }} jawaban
      </span>
      <span v-if="q.imageUrl" class="rounded border px-2 py-0.5 text-xs">Bergambar</span>
    </div>
    <p v-if="q.section" class="mt-2 text-xs text-muted-foreground">{{ q.section }}</p>
    <p class="mt-1 text-sm">{{ q.text }}</p>
    <ol
      v-if="q.type === 'CHOICE' && q.options?.length"
      class="mt-2 space-y-0.5 text-xs text-muted-foreground"
    >
      <li v-for="(opt, i) in q.options" :key="i">
        {{ CHOICE_LETTERS[i] }}. {{ opt
        }}<span v-if="q.otherOption === i + 1" class="font-medium text-foreground">
          (isian lain)</span
        >
      </li>
    </ol>
  </div>
</template>
