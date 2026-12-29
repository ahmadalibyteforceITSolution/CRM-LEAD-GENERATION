<script setup lang="ts">
import { computed } from 'vue';
import { LeadPriority } from '@/types/crm';
import { Flame, Sun, Snowflake, XCircle } from 'lucide-vue-next';

const props = defineProps<{
  priority: LeadPriority;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}>();

const config = computed(() => {
  switch (props.priority) {
    case 'Hot':
      return {
        label: 'Hot Lead',
        icon: Flame,
        badgeClass: 'bg-red-950/60 text-red-300 border-red-600/50',
        dotClass: 'bg-red-500 animate-pulse'
      };
    case 'Warm':
      return {
        label: 'Warm Lead',
        icon: Sun,
        badgeClass: 'bg-amber-950/50 text-amber-300 border-amber-700/50',
        dotClass: 'bg-amber-400'
      };
    case 'Cold':
      return {
        label: 'Cold Lead',
        icon: Snowflake,
        badgeClass: 'bg-sky-950/50 text-sky-300 border-sky-700/50',
        dotClass: 'bg-sky-400'
      };
    case 'Not Qualified':
    default:
      return {
        label: 'Not Qualified',
        icon: XCircle,
        badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-700',
        dotClass: 'bg-zinc-500'
      };
  }
});
</script>

<template>
  <span
    :class="[
      'inline-flex items-center gap-1.5 font-medium rounded-full border transition-colors select-none',
      size === 'sm' ? 'px-2 py-0.5 text-xs' : size === 'lg' ? 'px-3 py-1.5 text-sm font-semibold' : 'px-2.5 py-1 text-xs',
      config.badgeClass
    ]"
  >
    <span :class="['w-1.5 h-1.5 rounded-full', config.dotClass]"></span>
    <component v-if="showIcon" :is="config.icon" class="w-3.5 h-3.5" />
    <span>{{ props.priority }}</span>
  </span>
</template>
