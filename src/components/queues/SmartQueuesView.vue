<script setup lang="ts">
import { computed } from 'vue';
import { useCRMStore } from '@/stores/crmStore';
import { SmartQueueFilter, Lead } from '@/types/crm';
import PriorityBadge from '@/components/common/PriorityBadge.vue';
import StageBadge from '@/components/common/StageBadge.vue';
import RuleHealthBadge from '@/components/common/RuleHealthBadge.vue';
import { formatDate, isFollowUpOverdue, isFollowUpDueToday } from '@/utils/dateUtils';
import {
  Calendar,
  AlertTriangle,
  Clock,
  Flame,
  FileText,
  UserX,
  PhoneOff,
  PhoneCall,
  MessageCircle,
  CheckCircle2,
  Building,
  ArrowRight,
  ShieldAlert,
  Inbox
} from 'lucide-vue-next';

const store = useCRMStore();

const queueTabs = [
  { id: 'due_today', label: 'Due Today', icon: Calendar, color: 'text-amber-500', badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
  { id: 'overdue', label: 'Overdue Follow-Ups', icon: AlertTriangle, color: 'text-rose-500', badgeColor: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
  { id: 'upcoming', label: 'Upcoming Follow-Ups', icon: Clock, color: 'text-sky-500', badgeColor: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300' },
  { id: 'hot_leads', label: 'Hot Leads Requiring Action', icon: Flame, color: 'text-orange-500', badgeColor: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300' },
  { id: 'proposals_pending', label: 'Proposals Requiring Follow-Up', icon: FileText, color: 'text-purple-500', badgeColor: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' },
  { id: 'not_contacted', label: 'Leads Not Contacted', icon: UserX, color: 'text-slate-500', badgeColor: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300' },
  { id: 'no_response', label: 'Leads With No Response', icon: PhoneOff, color: 'text-yellow-600', badgeColor: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300' },
  { id: 'not_qualified', label: 'Not Qualified', icon: ShieldAlert, color: 'text-red-500', badgeColor: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300' }
];

function getQueueCount(id: string): number {
  switch (id) {
    case 'due_today': return store.queueFollowUpsDueToday.length;
    case 'overdue': return store.queueOverdueFollowUps.length;
    case 'upcoming': return store.queueUpcomingFollowUps.length;
    case 'hot_leads': return store.queueHotLeadsRequiringAction.length;
    case 'proposals_pending': return store.queueProposalsRequiringFollowUp.length;
    case 'not_contacted': return store.queueNotContacted.length;
    case 'no_response': return store.queueNoResponse.length;
    case 'not_qualified': return store.queueNotQualified.length;
    case 'missing_rules': return store.nonCompliantLeads.length;
    default: return 0;
  }
}

const activeQueueLeads = computed(() => {
  switch (store.activeQueueFilter) {
    case 'due_today': return store.queueFollowUpsDueToday;
    case 'overdue': return store.queueOverdueFollowUps;
    case 'upcoming': return store.queueUpcomingFollowUps;
    case 'hot_leads': return store.queueHotLeadsRequiringAction;
    case 'proposals_pending': return store.queueProposalsRequiringFollowUp;
    case 'not_contacted': return store.queueNotContacted;
    case 'no_response': return store.queueNoResponse;
    case 'not_qualified': return store.queueNotQualified;
    case 'missing_rules': return store.nonCompliantLeads;
    default: return store.filteredLeads;
  }
});
</script>

<template>
  <div class="flex-1 flex flex-col h-full overflow-hidden bg-[#060608]">
    <!-- Header & Queue Selector Tabs -->
    <div class="p-3 sm:p-6 border-b border-white/[0.08] bg-[#0B0B0F]/95 backdrop-blur space-y-3">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
            <span>Smart Follow-Up Queues & Outreach Hub</span>
          </h2>
          <p class="text-[11px] sm:text-xs text-zinc-400">
            System automatically prioritizes follow-up tasks, calls, and WhatsApp touchpoints so zero deals drop.
          </p>
        </div>
      </div>

      <!-- Queue Pills -->
      <div class="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 text-xs touch-pan-x">
        <button
          v-for="tab in queueTabs"
          :key="tab.id"
          @click="store.activeQueueFilter = tab.id as SmartQueueFilter"
          :class="[
            'flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl font-bold transition-all border flex-shrink-0 text-xs',
            store.activeQueueFilter === tab.id
              ? 'bg-gradient-to-r from-red-700 to-red-600 text-white border-red-500 shadow-md shadow-red-700/30 scale-[1.02]'
              : 'bg-[#13131A] hover:bg-[#1B1B25] text-zinc-300 border-white/10'
          ]"
        >
          <component :is="tab.icon" class="w-3.5 h-3.5 flex-shrink-0" :class="store.activeQueueFilter === tab.id ? 'text-white' : tab.color" />
          <span class="whitespace-nowrap">{{ tab.label }}</span>
          <span
            :class="[
              'px-1.5 py-0.2 rounded-full text-[10px] font-extrabold flex-shrink-0',
              store.activeQueueFilter === tab.id ? 'bg-white/20 text-white' : tab.badgeColor
            ]"
          >
            {{ getQueueCount(tab.id) }}
          </span>
        </button>
      </div>
    </div>

    <!-- Active Queue Leads Cards List -->
    <div class="flex-1 overflow-y-auto p-3 sm:p-6 space-y-3">
      <div
        v-for="lead in activeQueueLeads"
        :key="lead.id"
        class="p-3.5 sm:p-4 rounded-2xl bg-[#0D0D12] border border-white/[0.08] hover:border-red-500/40 shadow-card hover:shadow-card-hover transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
      >
        <!-- Left: Lead Info -->
        <div class="flex items-start gap-2.5 sm:gap-3.5 flex-1 min-w-0 cursor-pointer" @click="store.openLeadDetail(lead.id)">
          <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-red-700 to-red-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center flex-shrink-0 shadow-sm shadow-red-700/30">
            {{ (lead?.name || '?').charAt(0).toUpperCase() }}
          </div>

          <div class="space-y-1 min-w-0 flex-1">
            <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <h3 class="font-extrabold text-xs sm:text-sm text-white group-hover:text-red-400 transition-colors truncate">
                {{ lead.name }}
              </h3>
              <PriorityBadge :priority="lead.priority" size="sm" />
              <StageBadge :stage="lead.stage" size="sm" />
              <RuleHealthBadge :lead="lead" />
            </div>

            <div class="text-[11px] sm:text-xs text-zinc-400 flex items-center gap-2 sm:gap-3 flex-wrap">
              <span class="font-semibold text-zinc-300 flex items-center gap-1 truncate">
                <Building class="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
                <span class="truncate">{{ lead.companyName || lead.projectLocation || 'Individual' }}</span>
              </span>
              <span>•</span>
              <span class="truncate">Source: <strong class="text-zinc-200">{{ lead.leadSource }}</strong></span>
              <span>•</span>
              <span class="truncate">Rep: <strong class="text-zinc-200">{{ lead.assignedSalesperson }}</strong></span>
            </div>

            <!-- Next Action & Due Date Highlight -->
            <div class="pt-1 flex items-center gap-1.5 sm:gap-2 flex-wrap text-xs">
              <span class="font-bold text-zinc-200 bg-[#14141C] px-2 py-0.5 rounded-lg border border-white/10 text-[11px] truncate max-w-full">
                Action: {{ lead.nextAction || lead.firstFollowUpComment || 'Outreach required' }}
              </span>

              <div
                v-if="lead.nextFollowUpDate"
                :class="[
                  'flex items-center gap-1 font-bold px-2 py-0.5 rounded-lg text-[11px] flex-shrink-0',
                  lead.stage !== 'Won / Closed' && lead.stage !== 'Lost' && isFollowUpOverdue(lead.nextFollowUpDate, lead.nextFollowUpTime)
                    ? 'bg-red-950/70 text-red-300 border border-red-700/50'
                    : lead.stage !== 'Won / Closed' && lead.stage !== 'Lost' && isFollowUpDueToday(lead.nextFollowUpDate)
                    ? 'bg-amber-950/60 text-amber-300 border border-amber-700/50'
                    : 'bg-[#14141C] text-zinc-300 border border-white/10'
                ]"
              >
                <Clock class="w-3 h-3 flex-shrink-0" />
                <span>{{ formatDate(lead.nextFollowUpDate, 'dd MMM') }} {{ lead.nextFollowUpTime }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Right: Fast Action Buttons -->
        <div class="grid grid-cols-2 sm:flex sm:items-center gap-2 flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/[0.06] w-full sm:w-auto">
          <button
            v-if="lead.nextFollowUpDate"
            @click="store.resolveFollowUpNotification(lead.id)"
            class="px-3 py-1.5 sm:py-2 rounded-xl bg-[#14141C] hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-700/50 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
            title="Mark follow-up notification resolved"
          >
            <CheckCircle2 class="w-3.5 h-3.5" />
            <span>Resolve</span>
          </button>

          <button
            @click="store.openQuickCall(lead.id)"
            class="px-3 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-red-700/25 active:scale-95 transition-all"
          >
            <PhoneCall class="w-3.5 h-3.5" />
            <span>Call Now</span>
          </button>

          <button
            @click="store.openQuickWhatsApp(lead.id)"
            class="px-3 py-1.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95 transition-all"
          >
            <MessageCircle class="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </button>

          <button
            @click="store.openLeadDetail(lead.id)"
            class="col-span-2 sm:col-span-1 p-2 rounded-xl bg-[#14141C] hover:bg-white/[0.08] border border-white/10 text-zinc-300 flex items-center justify-center gap-1 text-xs"
            title="Open Detail Drawer"
          >
            <span class="sm:hidden font-semibold">View Profile</span>
            <ArrowRight class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="activeQueueLeads.length === 0" class="py-20 text-center text-zinc-500">
        <Inbox class="w-12 h-12 mx-auto text-zinc-700 mb-3" />
        <h3 class="font-extrabold text-base text-zinc-300">Queue is Clear!</h3>
        <p class="text-xs text-zinc-500 mt-1">No pending leads in this specific queue. Great work!</p>
      </div>
    </div>
  </div>
</template>
