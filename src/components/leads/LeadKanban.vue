<script setup lang="ts">
import { ref, computed } from 'vue';
import { useCRMStore } from '@/stores/crmStore';
import { Lead, PipelineStage } from '@/types/crm';
import PriorityBadge from '@/components/common/PriorityBadge.vue';
import RuleHealthBadge from '@/components/common/RuleHealthBadge.vue';
import { formatDate, isFollowUpOverdue, isFollowUpDueToday } from '@/utils/dateUtils';
import {
  PhoneCall,
  MessageCircle,
  Clock,
  Building,
  Plus,
  ArrowRight,
  Sparkles,
  MoveRight,
  Pencil
} from 'lucide-vue-next';

const store = useCRMStore();

const stages: PipelineStage[] = [
  'New Lead',
  'Call Attempted',
  'Contacted',
  'WhatsApp Sent',
  'Interested',
  'Follow-Up Required',
  'Meeting Scheduled',
  'Proposal Sent',
  'Negotiation',
  'Won / Closed',
  'Lost'
];

function getStageLeads(stage: PipelineStage): Lead[] {
  return store.filteredLeads.filter(l => l.stage === stage);
}

function getStageTotalValue(stage: PipelineStage): number {
  return getStageLeads(stage).reduce((acc, l) => acc + (l.dealValue || 0), 0);
}

// Drag and drop support
const draggedLeadId = ref<string | null>(null);

function onDragStart(leadId: string, event: DragEvent) {
  draggedLeadId.value = leadId;
  if (event.dataTransfer) {
    event.dataTransfer.setData('text/plain', leadId);
    event.dataTransfer.effectAllowed = 'move';
  }
}

function onDragOver(event: DragEvent) {
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move';
  }
}

function onDrop(targetStage: PipelineStage, event: DragEvent) {
  event.preventDefault();
  const leadId = draggedLeadId.value || event.dataTransfer?.getData('text/plain');
  if (leadId) {
    store.updateLeadStage(leadId, targetStage);
    draggedLeadId.value = null;
  }
}

function getStageHeaderColor(stage: PipelineStage): string {
  switch (stage) {
    case 'New Lead': return 'border-t-red-500';
    case 'Call Attempted': return 'border-t-red-600';
    case 'Contacted': return 'border-t-zinc-400';
    case 'WhatsApp Sent': return 'border-t-emerald-500';
    case 'Interested': return 'border-t-amber-500';
    case 'Follow-Up Required': return 'border-t-orange-500';
    case 'Meeting Scheduled': return 'border-t-rose-500';
    case 'Proposal Sent': return 'border-t-red-400';
    case 'Negotiation': return 'border-t-amber-400';
    case 'Won / Closed': return 'border-t-emerald-500 bg-emerald-950/20';
    case 'Lost': return 'border-t-zinc-700 bg-zinc-950/40';
    default: return 'border-t-zinc-600';
  }
}

function moveToNextStage(lead: Lead, event: MouseEvent) {
  event.stopPropagation();
  const currentIndex = stages.indexOf(lead.stage);
  if (currentIndex < stages.length - 1) {
    store.updateLeadStage(lead.id, stages[currentIndex + 1]);
  }
}
</script>

<template>
  <div class="flex-1 flex flex-col h-full overflow-hidden bg-[#060608]">
    <!-- Kanban Header Info -->
    <div class="px-3 sm:px-6 py-2.5 sm:py-3 border-b border-white/[0.08] bg-[#0B0B0F]/95 backdrop-blur flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div class="flex items-center gap-2 sm:gap-3">
        <h2 class="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 sm:gap-2">
          <span>11-Stage Deal Pipeline</span>
          <span class="text-[11px] font-normal text-zinc-500 hidden md:inline">• Drag cards or use quick controls</span>
        </h2>
      </div>
      <div class="text-[11px] sm:text-xs font-semibold text-zinc-400">
        Active Pipeline Value: <strong class="text-red-400 font-mono font-bold">Rs. {{ store.activePipelineValue.toLocaleString() }}</strong>
      </div>
    </div>

    <!-- Horizontal Kanban Columns Container -->
    <div class="flex-1 overflow-x-auto overflow-y-hidden p-2.5 sm:p-4 flex gap-2.5 sm:gap-3.5 items-start select-none touch-pan-x">
      <div
        v-for="stage in stages"
        :key="stage"
        @dragover="onDragOver"
        @drop="onDrop(stage, $event)"
        :class="[
          'w-[270px] sm:w-72 md:w-80 flex-shrink-0 flex flex-col max-h-full rounded-2xl bg-[#0D0D12] border border-white/[0.08] border-t-4 shadow-card transition-all',
          getStageHeaderColor(stage)
        ]"
      >
        <!-- Column Header -->
        <div class="p-3 border-b border-white/[0.07] flex items-center justify-between">
          <div>
            <div class="flex items-center gap-1.5 font-bold text-xs text-zinc-100">
              <span>{{ stage }}</span>
              <span class="px-1.5 py-0.2 text-[11px] rounded-full bg-white/[0.07] font-extrabold text-zinc-300">
                {{ getStageLeads(stage).length }}
              </span>
            </div>
            <div class="text-[10px] text-zinc-500 font-medium mt-0.5">
              Rs. {{ getStageTotalValue(stage).toLocaleString() }}
            </div>
          </div>

          <button
            @click="store.isCreateLeadModalOpen = true"
            title="Add lead to this stage"
            class="p-1 rounded-lg hover:bg-red-600/20 text-zinc-400 hover:text-red-400 transition-colors"
          >
            <Plus class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Cards Container (scrollable) -->
        <div class="flex-1 overflow-y-auto p-2 space-y-2.5 min-h-[150px]">
          <div
            v-for="lead in getStageLeads(stage)"
            :key="lead.id"
            draggable="true"
            @dragstart="onDragStart(lead.id, $event)"
            @click="store.openLeadDetail(lead.id)"
            class="p-3 rounded-xl bg-[#13131A] hover:bg-[#191923] border border-white/[0.08] hover:border-red-500/40 shadow-card hover:shadow-card-hover cursor-grab active:cursor-grabbing transition-all group"
          >
            <!-- Card Top: Name & Priority -->
            <div class="flex items-start justify-between gap-1.5">
              <div>
                <h4 class="font-bold text-xs text-white group-hover:text-red-400 transition-colors">
                   {{ lead.name }}
                </h4>
                <div class="text-[11px] text-zinc-400 flex items-center gap-1 font-medium mt-0.5">
                  <Building class="w-3 h-3 text-zinc-500" />
                  <span class="truncate max-w-[130px]">{{ lead.companyName || lead.projectLocation || 'Individual' }}</span>
                </div>
                <div v-if="lead.projectType || lead.areaSize || lead.budgetRange" class="flex flex-wrap gap-1 mt-1 text-[9px] font-semibold">
                  <span v-if="lead.projectType" class="px-1 bg-white/[0.06] text-zinc-300 rounded border border-white/10 truncate max-w-[80px]">{{ lead.projectType }}</span>
                  <span v-if="lead.areaSize" class="px-1 bg-red-950/60 text-red-300 rounded border border-red-800/40 truncate max-w-[80px]">{{ lead.areaSize }}</span>
                  <span v-if="lead.budgetRange" class="px-1 bg-emerald-950/60 text-emerald-300 rounded border border-emerald-800/40 truncate max-w-[80px]">{{ lead.budgetRange }}</span>
                </div>
              </div>
              <PriorityBadge :priority="lead.priority" size="sm" />
            </div>

            <!-- Value & Source -->
            <div class="mt-2 flex items-center justify-between text-[11px]">
              <span class="font-bold text-emerald-400 bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-800/50">
                Rs. {{ (lead.dealValue || 0).toLocaleString() }}
              </span>
              <span class="text-[10px] text-zinc-400 font-medium bg-white/[0.05] px-1.5 py-0.5 rounded">
                {{ lead.leadSource }}
              </span>
            </div>

            <!-- Next Action Preview -->
            <div class="mt-2 p-1.5 rounded-lg bg-[#0A0A0E] border border-white/[0.06] text-[11px]">
              <div class="text-zinc-300 font-medium truncate">
                {{ lead.nextAction || lead.firstFollowUpComment || 'Next action not set' }}
              </div>
              <div
                v-if="lead.nextFollowUpDate"
                :class="[
                  'flex items-center gap-1 text-[10px] mt-1 font-semibold',
                  lead.stage !== 'Won / Closed' && lead.stage !== 'Lost' && isFollowUpOverdue(lead.nextFollowUpDate, lead.nextFollowUpTime)
                    ? 'text-red-400'
                    : lead.stage !== 'Won / Closed' && lead.stage !== 'Lost' && isFollowUpDueToday(lead.nextFollowUpDate)
                    ? 'text-amber-400'
                    : 'text-zinc-500'
                ]"
              >
                <Clock class="w-2.5 h-2.5" />
                <span>{{ formatDate(lead.nextFollowUpDate, 'dd MMM') }} {{ lead.nextFollowUpTime }}</span>
              </div>
            </div>

            <!-- Card Bottom: Rep, 5-Rule, Quick Action CTAs -->
            <div class="mt-2.5 pt-2 border-t border-white/[0.07] flex items-center justify-between" @click.stop>
              <RuleHealthBadge :lead="lead" />

              <div class="flex items-center gap-1">
                <button
                  @click="store.openEditLead(lead.id)"
                  title="Edit Lead Profile"
                  class="p-1 rounded-md bg-amber-950/60 hover:bg-amber-600 text-amber-300 hover:text-white transition-colors"
                >
                  <Pencil class="w-3 h-3" />
                </button>
                <button
                  @click="store.openQuickCall(lead.id)"
                  title="Cold Call"
                  class="p-1 rounded-md bg-red-950/70 hover:bg-red-600 text-red-300 hover:text-white transition-colors"
                >
                  <PhoneCall class="w-3 h-3" />
                </button>
                <button
                  @click="store.openQuickWhatsApp(lead.id)"
                  title="WhatsApp"
                  class="p-1 rounded-md bg-emerald-950/60 hover:bg-emerald-600 text-emerald-300 hover:text-white transition-colors"
                >
                  <MessageCircle class="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          <!-- Empty placeholder -->
          <div
            v-if="getStageLeads(stage).length === 0"
            class="h-28 border-2 border-dashed border-white/10 rounded-xl flex flex-col items-center justify-center text-zinc-500 text-xs text-center p-3"
          >
            <span>No leads in {{ stage }}</span>
            <span class="text-[10px] text-zinc-600 mt-1">Drop leads here</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
