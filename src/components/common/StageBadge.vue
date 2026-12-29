<script setup lang="ts">
import { computed } from 'vue';
import { PipelineStage } from '@/types/crm';

const props = defineProps<{
  stage: PipelineStage | string;
  size?: 'sm' | 'md';
}>();

const stageStyles = computed(() => {
  switch (props.stage) {
    case 'New Lead':
      return 'bg-red-950/50 text-red-300 border-red-800/60';
    case 'Call Attempted':
      return 'bg-red-900/40 text-red-200 border-red-700/60';
    case 'Contacted':
      return 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-900 dark:text-zinc-200 dark:border-zinc-700';
    case 'WhatsApp Sent':
      return 'bg-emerald-950/50 text-emerald-300 border-emerald-800/60';
    case 'Interested':
      return 'bg-amber-950/50 text-amber-300 border-amber-800/60';
    case 'Follow-Up Required':
      return 'bg-orange-950/50 text-orange-300 border-orange-800/60';
    case 'Meeting Scheduled':
      return 'bg-rose-950/50 text-rose-300 border-rose-800/60';
    case 'Proposal Sent':
      return 'bg-red-950/70 text-red-200 border-red-600/60';
    case 'Negotiation':
      return 'bg-amber-950/60 text-amber-200 border-amber-600/60';
    case 'Won / Closed':
      return 'bg-emerald-900/60 text-emerald-200 border-emerald-600/70 font-semibold shadow-sm';
    case 'Lost':
      return 'bg-zinc-100 text-zinc-500 border-zinc-300 dark:bg-zinc-900/90 dark:text-zinc-500 dark:border-zinc-800';
    default:
      return 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700';
  }
});
</script>

<template>
  <span
    :class="[
      'inline-flex items-center font-medium rounded-md border tracking-tight',
      size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs',
      stageStyles
    ]"
  >
    {{ props.stage }}
  </span>
</template>
