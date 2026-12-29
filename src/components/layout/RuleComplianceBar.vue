<script setup lang="ts">
import { computed } from 'vue';
import { useCRMStore } from '@/stores/crmStore';
import { ShieldCheck, ShieldAlert, Sparkles, Filter, CheckCircle2 } from 'lucide-vue-next';

const store = useCRMStore();

const nonCompliantCount = computed(() => store.nonCompliantLeads.length);
const rate = computed(() => store.complianceRate);
const isFilteringRules = computed(() => store.activeQueueFilter === 'missing_rules');

function toggleRuleFilter() {
  if (store.activeQueueFilter === 'missing_rules') {
    store.activeQueueFilter = 'all';
  } else {
    store.activeQueueFilter = 'missing_rules';
    store.currentView = 'table';
  }
}
</script>

<template>
  <div class="theme-dark-surface border-b border-red-900/40 bg-gradient-to-r from-[#090406] via-[#26060C] to-[#090406] text-white px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs flex flex-wrap items-center justify-between gap-2 shadow-inner">
    <!-- Left: 5 Rules Badge and compact description -->
    <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap min-w-0">
      <div class="flex items-center gap-1 sm:gap-1.5 px-2 py-0.5 rounded bg-red-600/20 text-red-300 font-semibold border border-red-500/35 text-[10px] sm:text-xs flex-shrink-0">
        <Sparkles class="w-3 h-3 text-red-400" />
        <span>5 Golden Rules</span>
      </div>
      <span class="text-zinc-300 font-medium text-[10px] sm:text-xs hidden md:inline truncate">
        Every lead:
        <strong class="text-white font-semibold">Assigned</strong> +
        <strong class="text-white font-semibold">Status</strong> +
        <strong class="text-white font-semibold">Last Contact</strong> +
        <strong class="text-white font-semibold">Next Action</strong> +
        <strong class="text-white font-semibold">Follow-Up</strong>
      </span>
      <span class="text-zinc-300 font-medium text-[10px] md:hidden truncate">
        Assigned • Status • Contact • Action • Follow-Up
      </span>
    </div>

    <!-- Right: Health Progress & Action Button -->
    <div class="flex items-center gap-2 sm:gap-2.5 flex-shrink-0 ml-auto">
      <!-- Health meter -->
      <div v-if="store.isLoading && !store.hasLoadedOnce" class="flex items-center gap-1.5 bg-black/60 px-2.5 py-0.5 rounded-full border border-white/10 text-[10px] sm:text-xs text-zinc-300 font-semibold">
        <span>Syncing...</span>
      </div>
      <template v-else>
      <div class="flex items-center gap-1.5 bg-black/60 px-2 py-0.5 rounded-full border border-white/10 text-[10px] sm:text-xs">
        <div class="w-12 sm:w-20 h-1.5 sm:h-2 bg-zinc-800 rounded-full overflow-hidden flex">
          <div
            class="h-full transition-all duration-500 rounded-full"
            :class="rate >= 90 ? 'bg-emerald-400' : rate >= 70 ? 'bg-amber-400' : 'bg-red-500'"
            :style="{ width: `${rate}%` }"
          ></div>
        </div>
        <span class="font-bold" :class="rate >= 90 ? 'text-emerald-400' : rate >= 70 ? 'text-amber-400' : 'text-red-400'">
          {{ rate }}%
        </span>
      </div>

      <!-- Quick Action Button -->
      <button
        v-if="nonCompliantCount > 0"
        @click="toggleRuleFilter"
        :class="[
          'inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md font-semibold text-[10px] sm:text-xs transition-all shadow-sm',
          isFilteringRules
            ? 'bg-red-600 text-white ring-2 ring-red-400/50'
            : 'bg-red-600/20 hover:bg-red-600/35 text-red-200 border border-red-500/40'
        ]"
      >
        <ShieldAlert class="w-3 h-3 sm:w-3.5 sm:h-3.5 text-red-400 animate-pulse flex-shrink-0" />
        <span class="hidden sm:inline">{{ isFilteringRules ? 'Showing ' + nonCompliantCount + ' Non-Compliant' : nonCompliantCount + ' Missing Rules - Fix Now' }}</span>
        <span class="sm:hidden">{{ nonCompliantCount }} Fix</span>
      </button>
      <div v-else class="flex items-center gap-1 text-emerald-400 font-semibold text-[10px] sm:text-xs">
        <CheckCircle2 class="w-3.5 h-3.5 flex-shrink-0" />
        <span class="hidden sm:inline">100% Complete</span>
        <span class="sm:hidden">100%</span>
      </div>
      </template>
    </div>
  </div>
</template>
