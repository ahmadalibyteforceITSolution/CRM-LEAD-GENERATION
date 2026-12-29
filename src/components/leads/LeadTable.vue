<script setup lang="ts">
import { ref, computed } from 'vue';
import { useCRMStore } from '@/stores/crmStore';
import { Lead, PipelineStage, LeadPriority, LeadSource } from '@/types/crm';
import PriorityBadge from '@/components/common/PriorityBadge.vue';
import StageBadge from '@/components/common/StageBadge.vue';
import RuleHealthBadge from '@/components/common/RuleHealthBadge.vue';
import { formatDate, isFollowUpOverdue, isFollowUpDueToday } from '@/utils/dateUtils';
import { sanitizePhoneForTel } from '@/utils/phoneUtils';
import {
  PhoneCall,
  MessageCircle,
  Clock,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  UserCheck,
  Building,
  MapPin,
  Flame,
  CheckCircle2,
  Trash2,
  LayoutGrid,
  Table as TableIcon,
  X,
  AlertCircle,
  Pencil
} from 'lucide-vue-next';
import { watch } from 'vue';

const store = useCRMStore();
const mobileViewMode = ref<'cards' | 'table'>('cards');

// --- Sorting & Pagination State & Logic ---
type SortKey = 'name' | 'stage' | 'priority' | 'assignedSalesperson' | 'nextFollowUpDate' | 'dealValue' | '';
const sortKey = ref<SortKey>('');
const sortDir = ref<'asc' | 'desc'>('asc');

function toggleSort(key: SortKey) {
  if (sortKey.value === key) {
    if (sortDir.value === 'asc') {
      sortDir.value = 'desc';
    } else {
      sortKey.value = '';
      sortDir.value = 'asc';
    }
  } else {
    sortKey.value = key;
    sortDir.value = 'asc';
  }
  currentPage.value = 1;
}

const priorityWeight: Record<string, number> = { Hot: 1, Warm: 2, Cold: 3, 'Not Qualified': 4 };

const sortedLeads = computed(() => {
  const list = [...store.filteredLeads];
  if (!sortKey.value) return list;
  const dir = sortDir.value === 'asc' ? 1 : -1;
  return list.sort((a, b) => {
    switch (sortKey.value) {
      case 'name':
        return (a.name || '').localeCompare(b.name || '') * dir;
      case 'dealValue':
        return ((a.dealValue || 0) - (b.dealValue || 0)) * dir;
      case 'stage':
        return (a.stage || '').localeCompare(b.stage || '') * dir;
      case 'priority':
        return ((priorityWeight[a.priority] || 99) - (priorityWeight[b.priority] || 99)) * dir;
      case 'assignedSalesperson':
        return (a.assignedSalesperson || '').localeCompare(b.assignedSalesperson || '') * dir;
      case 'nextFollowUpDate':
        return (a.nextFollowUpDate || '9999-99-99').localeCompare(b.nextFollowUpDate || '9999-99-99') * dir;
      default:
        return 0;
    }
  });
});

function isLeadOverdue(lead: Lead): boolean {
  if (lead.stage === 'Won / Closed' || lead.stage === 'Lost') return false;
  return isFollowUpOverdue(lead.nextFollowUpDate, lead.nextFollowUpTime);
}

function isLeadDueToday(lead: Lead): boolean {
  if (lead.stage === 'Won / Closed' || lead.stage === 'Lost') return false;
  return isFollowUpDueToday(lead.nextFollowUpDate);
}

const currentPage = ref(1);
const itemsPerPage = ref(10);
const pageSizeOptions = [10, 25, 50, 100];

// Reset to page 1 whenever any filter or search query changes
watch(
  [
    () => store.searchQuery,
    () => store.selectedStageFilter,
    () => store.selectedPriorityFilter,
    () => store.selectedSourceFilter,
    () => store.selectedSalespersonFilter,
    () => store.activeQueueFilter,
    () => store.startDateFilter,
    () => store.endDateFilter
  ],
  () => {
    currentPage.value = 1;
  }
);

// If filtered leads change and current page is out of range, clamp it
watch(
  () => store.filteredLeads.length,
  (newLength) => {
    const maxPage = Math.max(1, Math.ceil(newLength / itemsPerPage.value));
    if (currentPage.value > maxPage) {
      currentPage.value = maxPage;
    }
  }
);

const totalLeads = computed(() => sortedLeads.value.length);
const totalPages = computed(() => Math.max(1, Math.ceil(totalLeads.value / itemsPerPage.value)));

const paginatedLeads = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value;
  return sortedLeads.value.slice(start, start + itemsPerPage.value);
});

const startItemIndex = computed(() => {
  if (totalLeads.value === 0) return 0;
  return (currentPage.value - 1) * itemsPerPage.value + 1;
});

const endItemIndex = computed(() => {
  return Math.min(currentPage.value * itemsPerPage.value, totalLeads.value);
});

function goToPage(page: number) {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page;
  }
}

function prevPage() {
  if (currentPage.value > 1) {
    currentPage.value--;
  }
}

function nextPage() {
  if (currentPage.value < totalPages.value) {
    currentPage.value++;
  }
}

const allStages: PipelineStage[] = [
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

const allSources: LeadSource[] = [
  'Google Maps',
  'Google Search / SERP',
  'LinkedIn',
  'Website',
  'Google Ads',
  'Meta Ads',
  'Referral',
  'Existing Database',
  'Other'
];

const allPriorities: LeadPriority[] = ['Hot', 'Warm', 'Cold', 'Not Qualified'];

const assignableSalespersons = computed(() => {
  return store.salespersons.filter(sp => sp.role !== 'SuperAdmin' && sp.name.toLowerCase() !== 'superadmin');
});

function handleAssigneeChange(lead: Lead, event: Event) {
  const target = event.target as HTMLSelectElement;
  const newRep = target.value;
  const leadId = lead.id || (lead as any)._id;
  if (!leadId || !newRep) return;
  store.updateLead(leadId, {
    assignedSalesperson: newRep,
    currentOwner: newRep,
    nextFollowUpOwner: newRep
  });
  showToast(`Lead "${lead.name}" assigned to ${newRep}.`, 'success');
}

function handleStageChange(lead: Lead, event: Event) {
  const target = event.target as HTMLSelectElement;
  store.updateLeadStage(lead.id, target.value as PipelineStage);
}

function handlePriorityChange(lead: Lead, event: Event) {
  const target = event.target as HTMLSelectElement;
  const newPriority = target.value as LeadPriority;
  const leadId = lead.id || (lead as any)._id;
  if (!leadId) return;
  
  if (newPriority === 'Not Qualified') {
    const reason = window.prompt(`Please enter the reason why lead "${lead.name}" is Not Qualified:`);
    if (reason === null) {
      target.value = lead.priority;
      return;
    }
    store.updateLead(leadId, { 
      priority: newPriority, 
      notQualifiedReason: reason.trim() 
    });
  } else {
    store.updateLead(leadId, { priority: newPriority });
  }
}

// --- In-App Delete Confirmation Modal & Popup Toast (NO BROWSER ALERTS) ---
const isDeleteConfirmModalOpen = ref(false);
const leadToDelete = ref<Lead | null>(null);
const isDeletingLead = ref(false);

const toastMessage = ref<string | null>(null);
const toastType = ref<'success' | 'error'>('success');
let toastTimer: any = null;

function showToast(msg: string, type: 'success' | 'error' = 'success') {
  toastMessage.value = msg;
  toastType.value = type;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastMessage.value = null;
  }, 4000);
}

function openDeleteModal(lead: Lead, event?: MouseEvent) {
  if (event) event.stopPropagation();
  if (store.currentUser?.role !== 'SuperAdmin') {
    showToast('Permission denied: Only SuperAdmin can delete leads.', 'error');
    return;
  }
  leadToDelete.value = lead;
  isDeleteConfirmModalOpen.value = true;
}

function closeDeleteModal() {
  if (isDeletingLead.value) return;
  isDeleteConfirmModalOpen.value = false;
  leadToDelete.value = null;
}

async function executeDeleteLead() {
  if (!leadToDelete.value) return;
  const lead = leadToDelete.value;
  const targetId = lead.id || (lead as any)._id;
  const leadTitle = lead.name || lead.companyName || 'Lead';

  if (!targetId) {
    closeDeleteModal();
    return;
  }

  isDeletingLead.value = true;
  try {
    const success = await store.deleteLead(targetId);
    isDeletingLead.value = false;
    isDeleteConfirmModalOpen.value = false;
    leadToDelete.value = null;
    if (success) {
      showToast(`Lead "${leadTitle}" was permanently deleted from database.`, 'success');
    } else {
      showToast(`Lead "${leadTitle}" was removed.`, 'success');
    }
  } catch (err: any) {
    isDeletingLead.value = false;
    showToast(`Failed to delete lead: ${err.message || 'Server error'}`, 'error');
  }
}

function resetAllFilters() {
  store.selectedStageFilter = 'all';
  store.selectedPriorityFilter = 'all';
  store.selectedSourceFilter = 'all';
  store.selectedSalespersonFilter = 'all';
  store.activeQueueFilter = 'all';
  store.startDateFilter = '';
  store.endDateFilter = '';
  store.searchQuery = '';
}
</script>

<template>
  <div class="flex-1 flex flex-col h-full overflow-hidden bg-[#060608]">
    <!-- Filter & Control Toolbar -->
    <div class="p-3 sm:p-4 border-b border-white/[0.08] bg-[#0B0B0F]/95 backdrop-blur flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 flex-1">
        <!-- Stage Filter -->
        <div class="flex items-center gap-1 sm:gap-1.5 bg-[#13131A] px-2 sm:px-3 py-1.5 rounded-xl border border-white/10 text-xs">
          <span class="text-zinc-400 font-medium text-[11px] sm:text-xs">Stage:</span>
          <select
            v-model="store.selectedStageFilter"
            class="bg-transparent font-semibold text-zinc-100 focus:outline-none cursor-pointer text-xs w-full truncate"
          >
            <option value="all">All Stages ({{ store.leads.length }})</option>
            <option v-for="s in allStages" :key="s" :value="s">
              {{ s }} ({{ store.leads.filter(l => l.stage === s).length }})
            </option>
          </select>
        </div>

        <!-- Priority Filter -->
        <div class="flex items-center gap-1 sm:gap-1.5 bg-[#13131A] px-2 sm:px-3 py-1.5 rounded-xl border border-white/10 text-xs">
          <span class="text-zinc-400 font-medium text-[11px] sm:text-xs">Priority:</span>
          <select
            v-model="store.selectedPriorityFilter"
            class="bg-transparent font-semibold text-zinc-100 focus:outline-none cursor-pointer text-xs w-full truncate"
          >
            <option value="all">All Priorities</option>
            <option v-for="p in allPriorities" :key="p" :value="p">{{ p }}</option>
          </select>
        </div>

        <!-- Source Filter -->
        <div class="col-span-2 sm:col-span-1 flex items-center gap-1 sm:gap-1.5 bg-[#13131A] px-2 sm:px-3 py-1.5 rounded-xl border border-white/10 text-xs">
          <span class="text-zinc-400 font-medium text-[11px] sm:text-xs">Source:</span>
          <select
            v-model="store.selectedSourceFilter"
            class="bg-transparent font-semibold text-zinc-100 focus:outline-none cursor-pointer max-w-full sm:max-w-[140px] truncate text-xs w-full"
          >
            <option value="all">All Sources</option>
            <option v-for="src in allSources" :key="src" :value="src">{{ src }}</option>
          </select>
        </div>

        <!-- Date Range Filter -->
        <div class="col-span-2 sm:col-span-1 flex items-center gap-1 sm:gap-1.5 bg-[#13131A] px-2 sm:px-3 py-1.5 rounded-xl border border-white/10 text-xs">
          <span class="text-zinc-400 font-medium text-[11px] sm:text-xs">From:</span>
          <input
            type="date"
            v-model="store.startDateFilter"
            class="bg-transparent font-semibold text-zinc-100 focus:outline-none cursor-pointer text-xs w-24 sm:w-28"
          />
          <span class="text-zinc-400 font-medium text-[11px] sm:text-xs">To:</span>
          <input
            type="date"
            v-model="store.endDateFilter"
            class="bg-transparent font-semibold text-zinc-100 focus:outline-none cursor-pointer text-xs w-24 sm:w-28"
          />
        </div>

        <!-- Clear filters button -->
        <button
          v-if="store.selectedStageFilter !== 'all' || store.selectedPriorityFilter !== 'all' || store.selectedSourceFilter !== 'all' || store.selectedSalespersonFilter !== 'all' || store.activeQueueFilter !== 'all' || store.startDateFilter || store.endDateFilter"
          @click="resetAllFilters"
          class="col-span-2 sm:col-span-1 text-xs text-red-400 hover:text-red-300 hover:underline font-semibold px-2 py-1 text-left sm:text-center"
        >
          Reset Filters
        </button>
      </div>

      <div class="flex items-center justify-between sm:justify-end gap-3 text-xs text-zinc-400 font-medium border-t sm:border-t-0 pt-2 sm:pt-0 border-white/[0.06]">
        <!-- Mobile View Toggle -->
        <div class="flex items-center md:hidden bg-[#13131A] border border-white/10 p-0.5 rounded-lg">
          <button
            @click="mobileViewMode = 'cards'"
            :class="['px-2 py-1 rounded text-[11px] font-bold transition-all flex items-center gap-1', mobileViewMode === 'cards' ? 'bg-red-600 text-white shadow-sm' : 'text-zinc-400']"
          >
            <LayoutGrid class="w-3 h-3" />
            <span>Cards</span>
          </button>
          <button
            @click="mobileViewMode = 'table'"
            :class="['px-2 py-1 rounded text-[11px] font-bold transition-all flex items-center gap-1', mobileViewMode === 'table' ? 'bg-red-600 text-white shadow-sm' : 'text-zinc-400']"
          >
            <TableIcon class="w-3 h-3" />
            <span>Table</span>
          </button>
        </div>

        <div v-if="store.isLoading && !store.hasLoadedOnce" class="text-zinc-400">
          Loading leads...
        </div>
        <div v-else>
          Showing <strong class="text-white">{{ store.filteredLeads.length }}</strong> of {{ store.leads.length }} leads
        </div>
      </div>
    </div>

    <!-- MOBILE CARDS VIEW -->
    <div
      v-if="mobileViewMode === 'cards'"
      class="md:hidden flex-1 overflow-y-auto p-3 space-y-3"
    >
      <div
        v-for="lead in paginatedLeads"
        :key="'m-' + lead.id"
        @click="store.openLeadDetail(lead.id)"
        class="p-3.5 rounded-2xl bg-[#0D0D12] border border-white/[0.08] hover:border-red-500/40 shadow-card space-y-2.5 transition-all cursor-pointer"
      >
        <!-- Card Top: Name, Value, Priority -->
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 rounded-full bg-gradient-to-br from-red-700 to-red-500 text-white font-bold flex items-center justify-center flex-shrink-0 text-xs shadow-sm">
              {{ (lead?.name || '?').charAt(0).toUpperCase() }}
            </div>
            <div class="min-w-0">
              <h4 class="font-bold text-white text-xs truncate">{{ lead.name }}</h4>
              <p class="text-[11px] text-zinc-400 truncate flex items-center gap-1">
                <MapPin class="w-3 h-3 text-red-400 flex-shrink-0" />
                <span class="truncate">{{ lead.projectLocation || lead.city || lead.companyName || 'No location' }}</span>
              </p>
            </div>
          </div>

          <div class="flex items-center gap-1.5 flex-shrink-0">
            <span v-if="lead.budgetRange || lead.dealValue" class="text-[10px] font-bold text-emerald-300 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-700/50">
              {{ lead.budgetRange || ('Rs. ' + (lead.dealValue || 0).toLocaleString()) }}
            </span>
            <PriorityBadge :priority="lead.priority" size="sm" />
          </div>
        </div>

        <!-- Middle Badges & Stage selector -->
        <div class="flex items-center justify-between gap-2 flex-wrap text-xs pt-1 border-t border-white/[0.06]" @click.stop>
          <div class="flex items-center gap-1.5 flex-wrap">
            <select
              :value="lead.stage"
              @change="handleStageChange(lead, $event)"
              class="text-[11px] font-semibold rounded-lg px-2 py-1 bg-[#14141C] text-zinc-100 border border-white/10 focus:outline-none cursor-pointer"
            >
              <option v-for="s in allStages" :key="s" :value="s">{{ s }}</option>
            </select>
            <RuleHealthBadge :lead="lead" />
          </div>

          <span class="text-[10px] text-zinc-500 font-medium truncate">
            {{ lead.dateLeadAdded ? formatDate(lead.dateLeadAdded, 'dd MMM yyyy') : '' }}
          </span>
        </div>

        <!-- Follow-up & Comments Preview -->
        <div class="p-2 rounded-xl bg-[#13131A] border border-white/[0.06] text-xs space-y-1">
          <div class="text-zinc-200 font-medium truncate">
            {{ lead.serviceRequired || lead.nextAction || 'No service / action set' }}
          </div>
          <div v-if="lead.firstFollowUpComment" class="text-[11px] text-zinc-400 truncate">
            1st: {{ lead.firstFollowUpComment }}
          </div>
          <div v-if="lead.secondFollowUpComment" class="text-[11px] text-zinc-400 truncate">
            2nd: {{ lead.secondFollowUpComment }}
          </div>
          <div
            v-if="lead.nextFollowUpDate"
            :class="[
              'flex items-center gap-1 text-[10px] mt-1 font-semibold',
              isLeadOverdue(lead)
                ? 'text-red-400'
                : isLeadDueToday(lead)
                ? 'text-amber-400'
                : 'text-zinc-400'
            ]"
          >
            <Clock class="w-3 h-3" />
            <span>Follow-up: {{ formatDate(lead.nextFollowUpDate, 'dd MMM yyyy') }} {{ lead.nextFollowUpTime }}</span>
          </div>
        </div>

        <!-- Quick Action CTAs -->
        <div class="flex items-center justify-between gap-2 pt-1" @click.stop>
          <div class="flex items-center gap-2">
            <a
              v-if="lead.phoneNumber"
              :href="'tel:' + sanitizePhoneForTel(lead.phoneNumber)"
              class="inline-flex items-center gap-1 text-xs text-red-400 font-semibold"
            >
              <PhoneCall class="w-3.5 h-3.5" />
              <span>Call</span>
            </a>
            <button
              v-if="lead.whatsAppNumber"
              @click="store.openQuickWhatsApp(lead.id)"
              class="inline-flex items-center gap-1 text-xs text-emerald-400 font-semibold"
            >
              <MessageCircle class="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
          </div>

          <div class="flex items-center gap-1.5">
            <button
              @click="store.openEditLead(lead.id)"
              class="px-2 py-1 rounded-lg bg-amber-950/60 hover:bg-amber-600 text-amber-300 hover:text-white text-xs font-bold transition-colors flex items-center gap-1"
              title="Edit Lead Profile"
            >
              <Pencil class="w-3 h-3" />
              <span>Edit</span>
            </button>
            <button
              @click="store.openQuickCall(lead.id)"
              class="px-2.5 py-1 rounded-lg bg-red-950/70 hover:bg-red-600 text-red-300 hover:text-white text-xs font-bold transition-colors"
            >
              Log Call
            </button>
            <button
              v-if="store.currentUser?.role === 'SuperAdmin'"
              @click="openDeleteModal(lead, $event)"
              class="p-1 text-zinc-500 hover:text-red-400"
              title="Delete Lead (SuperAdmin Only)"
            >
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="store.isLoading && !store.hasLoadedOnce" class="py-16 text-center text-zinc-400">
        <div class="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p class="text-xs font-semibold text-zinc-500">Syncing leads from database...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="store.filteredLeads.length === 0" class="py-16 text-center text-zinc-400">
        <div class="max-w-sm mx-auto space-y-3">
          <div class="w-12 h-12 rounded-full bg-[#13131A] border border-white/10 flex items-center justify-center mx-auto text-red-400">
            <Filter class="w-6 h-6" />
          </div>
          <h3 class="font-bold text-zinc-200 text-sm">
            {{ store.searchQuery ? `No leads found for "${store.searchQuery}"` : (store.leads.length === 0 ? 'No leads in CRM database' : 'No leads match your criteria') }}
          </h3>
          <p class="text-xs text-zinc-500">
            {{ store.searchQuery ? 'Check your spelling or try searching by name, company, rep, phone, or notes.' : (store.leads.length === 0 ? 'Get started by creating your first lead.' : 'Try adjusting your filters or date range.') }}
          </p>

          <button
            v-if="store.searchQuery"
            @click="store.searchQuery = ''"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#14141C] hover:bg-white/10 text-zinc-200 border border-white/10 transition-colors"
          >
            Clear Search
          </button>

          <button
            v-else-if="store.leads.length === 0"
            @click="store.isCreateLeadModalOpen = true"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white shadow-md shadow-red-700/30"
          >
            Create First Lead
          </button>

          <button
            v-else-if="store.leads.length > 0"
            @click="resetAllFilters"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-red-950/60 hover:bg-red-900/60 text-red-300 border border-red-800/60 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      </div>
    </div>

    <!-- DESKTOP & TABLET SPREADSHEET TABLE -->
    <div
      :class="[
        'flex-1 overflow-x-auto overflow-y-auto',
        mobileViewMode === 'cards' ? 'hidden md:block' : 'block'
      ]"
    >
      <table class="w-full min-w-[1380px] text-left border-collapse text-xs">
        <thead class="sticky top-0 bg-[#0E0709]/95 backdrop-blur z-10 border-b border-red-900/40">
          <tr class="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
            <th class="py-3 px-3 whitespace-nowrap">IN Date</th>
            <th @click="toggleSort('name')" class="py-3 px-3 cursor-pointer hover:text-red-400 select-none whitespace-nowrap">
              <div class="inline-flex items-center gap-1">
                <span>Client Name</span>
                <ArrowUp v-if="sortKey === 'name' && sortDir === 'asc'" class="w-3 h-3 text-red-500" />
                <ArrowDown v-else-if="sortKey === 'name' && sortDir === 'desc'" class="w-3 h-3 text-red-500" />
                <ArrowUpDown v-else class="w-3 h-3 opacity-40" />
              </div>
            </th>
            <th class="py-3 px-3 whitespace-nowrap">Phone / WhatsApp</th>
            <th class="py-3 px-3 whitespace-nowrap">Location / Area</th>
            <th class="py-3 px-3 whitespace-nowrap">Service Required</th>
            <th @click="toggleSort('dealValue')" class="py-3 px-3 cursor-pointer hover:text-red-400 select-none whitespace-nowrap">
              <div class="inline-flex items-center gap-1">
                <span>Budget (PKR)</span>
                <ArrowUp v-if="sortKey === 'dealValue' && sortDir === 'asc'" class="w-3 h-3 text-red-500" />
                <ArrowDown v-else-if="sortKey === 'dealValue' && sortDir === 'desc'" class="w-3 h-3 text-red-500" />
                <ArrowUpDown v-else class="w-3 h-3 opacity-40" />
              </div>
            </th>
            <th @click="toggleSort('priority')" class="py-3 px-3 cursor-pointer hover:text-red-400 select-none whitespace-nowrap">
              <div class="inline-flex items-center gap-1">
                <span>Lead Priority</span>
                <ArrowUp v-if="sortKey === 'priority' && sortDir === 'asc'" class="w-3 h-3 text-red-500" />
                <ArrowDown v-else-if="sortKey === 'priority' && sortDir === 'desc'" class="w-3 h-3 text-red-500" />
                <ArrowUpDown v-else class="w-3 h-3 opacity-40" />
              </div>
            </th>
            <th @click="toggleSort('nextFollowUpDate')" class="py-3 px-3 cursor-pointer hover:text-red-400 select-none whitespace-nowrap">
              <div class="inline-flex items-center gap-1">
                <span>Follow-up Date</span>
                <ArrowUp v-if="sortKey === 'nextFollowUpDate' && sortDir === 'asc'" class="w-3 h-3 text-red-500" />
                <ArrowDown v-else-if="sortKey === 'nextFollowUpDate' && sortDir === 'desc'" class="w-3 h-3 text-red-500" />
                <ArrowUpDown v-else class="w-3 h-3 opacity-40" />
              </div>
            </th>
            <th @click="toggleSort('stage')" class="py-3 px-3 cursor-pointer hover:text-red-400 select-none whitespace-nowrap">
              <div class="inline-flex items-center gap-1">
                <span>Lead Status</span>
                <ArrowUp v-if="sortKey === 'stage' && sortDir === 'asc'" class="w-3 h-3 text-red-500" />
                <ArrowDown v-else-if="sortKey === 'stage' && sortDir === 'desc'" class="w-3 h-3 text-red-500" />
                <ArrowUpDown v-else class="w-3 h-3 opacity-40" />
              </div>
            </th>
            <th @click="toggleSort('assignedSalesperson')" class="py-3 px-3 cursor-pointer hover:text-red-400 select-none whitespace-nowrap">
              <div class="inline-flex items-center gap-1">
                <span>Assigned Rep</span>
                <ArrowUp v-if="sortKey === 'assignedSalesperson' && sortDir === 'asc'" class="w-3 h-3 text-red-500" />
                <ArrowDown v-else-if="sortKey === 'assignedSalesperson' && sortDir === 'desc'" class="w-3 h-3 text-red-500" />
                <ArrowUpDown v-else class="w-3 h-3 opacity-40" />
              </div>
            </th>
            <th class="py-3 px-3 whitespace-nowrap">Requirements / NOT Qualified</th>
            <th class="py-3 px-3 whitespace-nowrap">1ST Follow-up Comment</th>
            <th class="py-3 px-3 whitespace-nowrap">2nd Follow-up Comment</th>
            <th class="py-3 px-3 text-right whitespace-nowrap">Actions</th>
          </tr>
        </thead>

        <tbody class="divide-y divide-white/[0.06] bg-[#09090D]">
          <tr
            v-for="lead in paginatedLeads"
            :key="lead.id"
            @click="store.openLeadDetail(lead.id)"
            class="cursor-pointer transition-colors group hover:bg-red-950/20"
          >
            <!-- IN Date -->
            <td class="py-3 px-3 whitespace-nowrap font-mono text-[11px] text-zinc-400">
              {{ lead.dateLeadAdded ? formatDate(lead.dateLeadAdded, 'dd/MM/yyyy') : '—' }}
            </td>

            <!-- Client Name -->
            <td class="py-3 px-3">
              <div class="flex items-center gap-2">
                <div class="w-7 h-7 rounded-full bg-gradient-to-br from-red-700 to-red-500 text-white font-bold flex items-center justify-center flex-shrink-0 text-[11px] shadow-sm">
                  {{ (lead?.name || '?').charAt(0).toUpperCase() }}
                </div>
                <div class="min-w-0">
                  <div class="font-bold text-white text-xs group-hover:text-red-400 transition-colors truncate max-w-[140px]">
                    {{ lead.name }}
                  </div>
                  <div v-if="lead.companyName" class="text-[10px] text-zinc-500 truncate max-w-[140px]">
                    {{ lead.companyName }}
                  </div>
                </div>
              </div>
            </td>

            <!-- Phone / WhatsApp -->
            <td class="py-3 px-3 whitespace-nowrap" @click.stop>
              <div class="space-y-0.5">
                <div v-if="lead.phoneNumber" class="flex items-center gap-1 text-zinc-200 font-mono text-[11px]">
                  <a :href="'tel:' + sanitizePhoneForTel(lead.phoneNumber)" class="hover:text-red-400 flex items-center gap-1">
                    <PhoneCall class="w-3 h-3 text-red-500" />
                    <span>{{ lead.phoneNumber }}</span>
                  </a>
                </div>
                <div v-if="lead.whatsAppNumber" class="flex items-center gap-1 font-mono text-[10px]">
                  <button @click="store.openQuickWhatsApp(lead.id)" class="hover:text-emerald-300 flex items-center gap-1 text-emerald-400 font-semibold">
                    <MessageCircle class="w-3 h-3" />
                    <span>WA Ready</span>
                  </button>
                </div>
              </div>
            </td>

            <!-- Location / Area -->
            <td class="py-3 px-3">
              <div class="max-w-[130px]">
                <div class="text-zinc-200 font-medium truncate">{{ lead.projectLocation || lead.city || '—' }}</div>
                <div v-if="lead.areaSize" class="text-[10px] text-zinc-500 truncate">{{ lead.areaSize }}</div>
              </div>
            </td>

            <!-- Service Required -->
            <td class="py-3 px-3">
              <div class="max-w-[140px]">
                <span class="text-zinc-200 font-medium truncate block">{{ lead.serviceRequired || lead.projectType || '—' }}</span>
              </div>
            </td>

            <!-- Budget (PKR) -->
            <td class="py-3 px-3 whitespace-nowrap font-mono text-[11px]">
              <span v-if="lead.budgetRange" class="text-emerald-400 font-bold">{{ lead.budgetRange }}</span>
              <span v-else-if="lead.dealValue" class="text-emerald-400 font-bold">Rs. {{ lead.dealValue.toLocaleString() }}</span>
              <span v-else class="text-zinc-600">—</span>
            </td>

            <!-- Lead Priority -->
            <td class="py-3 px-3" @click.stop>
              <select
                :value="lead.priority"
                @change="handlePriorityChange(lead, $event)"
                class="text-xs font-semibold rounded-lg px-2 py-1 bg-[#14141C] text-zinc-100 border border-white/10 focus:outline-none focus:ring-1 focus:ring-red-500 cursor-pointer"
              >
                <option value="Hot">🔥 Hot</option>
                <option value="Warm">🟡 Warm</option>
                <option value="Cold">🔵 Cold</option>
                <option value="Not Qualified">⚫ Not Qualified</option>
              </select>
            </td>

            <!-- Follow-up Date -->
            <td class="py-3 px-3 whitespace-nowrap">
              <div
                v-if="lead.nextFollowUpDate"
                :class="[
                  'flex items-center gap-1 text-[11px] font-semibold',
                  isLeadOverdue(lead)
                    ? 'text-red-400'
                    : isLeadDueToday(lead)
                    ? 'text-amber-400'
                    : 'text-zinc-300'
                ]"
              >
                <Clock class="w-3 h-3" />
                <span>{{ formatDate(lead.nextFollowUpDate, 'dd-MMM-yyyy') }}</span>
              </div>
              <span v-else class="text-zinc-600">—</span>
            </td>

            <!-- Lead Status -->
            <td class="py-3 px-3" @click.stop>
              <select
                :value="lead.stage"
                @change="handleStageChange(lead, $event)"
                class="text-xs font-semibold rounded-lg px-2 py-1 bg-[#14141C] text-zinc-100 border border-white/10 focus:outline-none focus:ring-1 focus:ring-red-500 cursor-pointer"
              >
                <option v-for="s in allStages" :key="s" :value="s">{{ s }}</option>
              </select>
            </td>

            <!-- Assigned Rep (SuperAdmin can reassign inline) -->
            <td class="py-3 px-3 whitespace-nowrap" @click.stop>
              <select
                v-if="store.currentUser?.role === 'SuperAdmin'"
                :value="lead.assignedSalesperson"
                @change="handleAssigneeChange(lead, $event)"
                class="text-xs font-semibold rounded-lg px-2 py-1 bg-[#14141C] text-zinc-100 border border-red-500/30 focus:outline-none focus:ring-1 focus:ring-red-500 cursor-pointer"
                title="Reassign lead to Sales Manager / Rep"
              >
                <option v-for="sp in assignableSalespersons" :key="sp.id" :value="sp.name">
                  {{ sp.name }}
                </option>
              </select>
              <span v-else class="text-xs font-semibold text-zinc-300">
                {{ lead.assignedSalesperson || 'Unassigned' }}
              </span>
            </td>

            <!-- Requirements / NOT Qualified -->
            <td class="py-3 px-3">
              <div class="max-w-[160px] truncate text-zinc-300" :title="lead.notQualifiedReason || lead.notes">
                {{ lead.notQualifiedReason || lead.notes || '—' }}
              </div>
            </td>

            <!-- 1ST Follow-up Comment -->
            <td class="py-3 px-3">
              <div class="max-w-[160px] truncate text-zinc-300" :title="lead.firstFollowUpComment">
                {{ lead.firstFollowUpComment || '—' }}
              </div>
            </td>

            <!-- 2nd Follow-up Comment -->
            <td class="py-3 px-3">
              <div class="max-w-[160px] truncate text-zinc-300" :title="lead.secondFollowUpComment">
                {{ lead.secondFollowUpComment || '—' }}
              </div>
            </td>

            <!-- Action Buttons -->
            <td class="py-3 px-3 text-right whitespace-nowrap" @click.stop>
              <div class="flex items-center justify-end gap-1.5">
                <!-- Edit Lead Button -->
                <button
                  @click="store.openEditLead(lead.id)"
                  title="Edit Lead Profile"
                  class="p-1.5 rounded-lg bg-amber-950/60 hover:bg-amber-600 text-amber-300 hover:text-white transition-colors"
                >
                  <Pencil class="w-3.5 h-3.5" />
                </button>

                <!-- Cold Call Button -->
                <button
                  @click="store.openQuickCall(lead.id)"
                  title="Log Cold Call"
                  class="p-1.5 rounded-lg bg-red-950/70 hover:bg-red-600 text-red-300 hover:text-white transition-colors"
                >
                  <PhoneCall class="w-3.5 h-3.5" />
                </button>

                <!-- WhatsApp Button -->
                <button
                  @click="store.openQuickWhatsApp(lead.id)"
                  title="Launch & Log WhatsApp"
                  class="p-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-600 text-emerald-300 hover:text-white transition-colors"
                >
                  <MessageCircle class="w-3.5 h-3.5" />
                </button>

                <!-- Delete button: SuperAdmin ONLY -->
                <button
                  v-if="store.currentUser?.role === 'SuperAdmin'"
                  @click="openDeleteModal(lead, $event)"
                  title="Delete Lead (SuperAdmin Only)"
                  class="p-1.5 rounded-lg hover:bg-red-950/80 text-zinc-500 hover:text-red-400 transition-colors"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </td>
          </tr>

          <!-- Loading State -->
          <tr v-if="store.isLoading && !store.hasLoadedOnce">
            <td colspan="14" class="py-16 text-center text-zinc-400">
              <div class="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
              <p class="text-xs font-semibold text-zinc-500">Syncing leads from database...</p>
            </td>
          </tr>

          <!-- Empty State -->
          <tr v-else-if="store.filteredLeads.length === 0">
            <td colspan="14" class="py-16 text-center text-zinc-400">
              <div class="max-w-sm mx-auto space-y-3">
                <div class="w-12 h-12 rounded-full bg-[#13131A] border border-white/10 flex items-center justify-center mx-auto text-red-400">
                  <Filter class="w-6 h-6" />
                </div>
                <h3 class="font-bold text-zinc-200 text-sm">
                  {{ store.searchQuery ? `No leads found for "${store.searchQuery}"` : (store.leads.length === 0 ? 'No leads in CRM database' : 'No leads match your criteria') }}
                </h3>
                <p class="text-xs text-zinc-500">
                  {{ store.searchQuery ? 'Check your spelling or try searching by name, company, rep, phone, or notes.' : (store.leads.length === 0 ? 'Get started by creating your first lead.' : 'Try adjusting your filters or date range.') }}
                </p>

                <button
                  v-if="store.searchQuery"
                  @click="store.searchQuery = ''"
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#14141C] hover:bg-white/10 text-zinc-200 border border-white/10 transition-colors"
                >
                  Clear Search
                </button>

                <button
                  v-else-if="store.leads.length === 0"
                  @click="store.isCreateLeadModalOpen = true"
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white shadow-md shadow-red-700/30"
                >
                  Create First Lead
                </button>

                <button
                  v-else-if="store.leads.length > 0"
                  @click="resetAllFilters"
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-red-950/60 hover:bg-red-900/60 text-red-300 border border-red-800/60 transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination Control Bar -->
    <div
      v-if="totalLeads > 0"
      class="p-3 sm:px-4 sm:py-2.5 border-t border-white/[0.08] bg-[#0B0B0F] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-zinc-400 z-10 flex-shrink-0"
    >
      <div class="flex items-center justify-between sm:justify-start gap-3">
        <span class="font-medium text-zinc-400">
          Showing <span class="font-bold text-white">{{ startItemIndex }}</span>–<span class="font-bold text-white">{{ endItemIndex }}</span> of <span class="font-bold text-white">{{ totalLeads }}</span> leads
        </span>

        <div class="flex items-center gap-1.5">
          <span class="text-[11px] text-zinc-500">Rows:</span>
          <select
            v-model.number="itemsPerPage"
            @change="currentPage = 1"
            class="bg-[#14141C] border border-white/10 rounded-lg px-2 py-1 text-xs font-semibold text-zinc-200 focus:outline-none cursor-pointer"
          >
            <option v-for="size in pageSizeOptions" :key="size" :value="size">{{ size }}</option>
          </select>
        </div>
      </div>

      <div class="flex items-center justify-center sm:justify-end gap-1">
        <button
          @click="goToPage(1)"
          :disabled="currentPage === 1"
          class="p-1.5 rounded-lg border border-white/10 hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="First Page"
        >
          <ChevronsLeft class="w-3.5 h-3.5" />
        </button>

        <button
          @click="prevPage"
          :disabled="currentPage === 1"
          class="p-1.5 rounded-lg border border-white/10 hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="Previous Page"
        >
          <ChevronLeft class="w-3.5 h-3.5" />
        </button>

        <div class="flex items-center gap-1 px-1">
          <template v-for="p in totalPages" :key="p">
            <button
              v-if="p === 1 || p === totalPages || (p >= currentPage - 1 && p <= currentPage + 1)"
              @click="goToPage(p)"
              :class="[
                'min-w-[28px] h-7 px-1.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-center',
                currentPage === p
                  ? 'bg-red-600 text-white shadow-sm shadow-red-600/35'
                  : 'hover:bg-white/[0.06] text-zinc-300'
              ]"
            >
              {{ p }}
            </button>
            <span
              v-else-if="p === currentPage - 2 || p === currentPage + 2"
              class="text-zinc-600 px-0.5"
            >
              ...
            </span>
          </template>
        </div>

        <button
          @click="nextPage"
          :disabled="currentPage === totalPages"
          class="p-1.5 rounded-lg border border-white/10 hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="Next Page"
        >
          <ChevronRight class="w-3.5 h-3.5" />
        </button>

        <button
          @click="goToPage(totalPages)"
          :disabled="currentPage === totalPages"
          class="p-1.5 rounded-lg border border-white/10 hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="Last Page"
        >
          <ChevronsRight class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>

    <!-- Custom In-App Delete Confirmation Popup Modal (SuperAdmin Only) -->
    <div
      v-if="isDeleteConfirmModalOpen && leadToDelete"
      class="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
      @click.self="closeDeleteModal"
    >
      <div class="bg-[#0D0D12] border border-red-900/50 rounded-3xl shadow-2xl max-w-md w-full p-6 text-xs space-y-4 animate-in zoom-in-95 duration-200">
        <div class="flex items-start gap-3.5">
          <div class="w-12 h-12 rounded-2xl bg-red-950/70 border border-red-700/50 text-red-400 flex items-center justify-center flex-shrink-0 shadow-inner">
            <Trash2 class="w-6 h-6" />
          </div>
          <div class="min-w-0 flex-1">
            <h3 class="text-base font-extrabold text-white">Delete Lead</h3>
            <p class="text-zinc-400 text-xs mt-0.5">
              Are you sure you want to permanently delete this lead?
            </p>
          </div>
          <button
            @click="closeDeleteModal"
            class="text-zinc-400 hover:text-white p-1 rounded-lg"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="p-3.5 rounded-2xl bg-[#14141C] border border-white/10 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <div class="font-bold text-white text-xs truncate">
              {{ leadToDelete.name || 'Unnamed Lead' }}
            </div>
            <PriorityBadge :priority="leadToDelete.priority" size="sm" />
          </div>
          <div class="text-[11px] text-zinc-400 flex items-center justify-between gap-2">
            <span class="truncate">{{ leadToDelete.companyName || leadToDelete.projectLocation || 'Individual' }}</span>
            <span class="font-mono font-semibold text-zinc-300">{{ leadToDelete.phoneNumber || 'No phone' }}</span>
          </div>
        </div>

        <div class="p-3 rounded-xl bg-red-950/40 border border-red-800/60 text-[11px] text-red-200 flex items-center gap-2">
          <AlertCircle class="w-4 h-4 flex-shrink-0 text-red-400" />
          <span>This will permanently delete this lead from <strong>MongoDB Atlas</strong>. This action cannot be undone.</span>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            @click="closeDeleteModal"
            :disabled="isDeletingLead"
            class="px-4 py-2 rounded-xl font-bold bg-[#14141C] hover:bg-white/10 text-zinc-200 border border-white/10 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="executeDeleteLead"
            :disabled="isDeletingLead"
            class="px-4 py-2 rounded-xl font-bold bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-600/30 flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <Trash2 class="w-3.5 h-3.5" />
            <span>{{ isDeletingLead ? 'Deleting...' : 'Yes, Delete Lead' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Toast Popup Notification -->
    <div
      v-if="toastMessage"
      class="fixed top-5 right-5 z-50 max-w-sm w-full animate-in slide-in-from-top-5 duration-300"
    >
      <div
        :class="[
          'p-3.5 rounded-2xl shadow-2xl backdrop-blur border flex items-center gap-3',
          toastType === 'success'
            ? 'bg-[#0D0D12]/95 text-white border-emerald-500/60 shadow-emerald-500/10'
            : 'bg-[#1A070A]/95 text-white border-red-500/60 shadow-red-500/15'
        ]"
      >
        <div
          :class="[
            'w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0',
            toastType === 'success' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
          ]"
        >
          <CheckCircle2 v-if="toastType === 'success'" class="w-4 h-4" />
          <AlertCircle v-else class="w-4 h-4" />
        </div>
        <div class="flex-1 min-w-0">
          <div class="font-bold text-xs">{{ toastType === 'success' ? 'Database Updated' : 'Notice' }}</div>
          <div class="text-[11px] text-zinc-300 truncate">{{ toastMessage }}</div>
        </div>
        <button
          @click="toastMessage = null"
          class="text-zinc-400 hover:text-white p-1 rounded-lg"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  </div>
</template>
