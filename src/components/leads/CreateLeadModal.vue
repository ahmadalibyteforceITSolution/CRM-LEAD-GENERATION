<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useCRMStore } from '@/stores/crmStore';
import { LeadSource, PipelineStage, LeadPriority, ContactChannel } from '@/types/crm';
import { getTodayString } from '@/utils/dateUtils';
import {
  UserPlus,
  X,
  AlertCircle
} from 'lucide-vue-next';

const store = useCRMStore();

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

// Form fields — ALL optional by default
const dateLeadAdded = ref(getTodayString());
const name = ref('');
const companyName = ref('');
const phoneNumber = ref('');
const whatsAppNumber = ref('');
const email = ref('');
const projectLocation = ref('');
const areaSize = ref('');
const serviceRequired = ref('');
const projectType = ref('Commercial');
const budgetRange = ref('');
const dealValue = ref<number | string>('');
const priority = ref<LeadPriority>('Hot');
const nextFollowUpDate = ref('');
const nextFollowUpTime = ref('');
const stage = ref<PipelineStage>('New Lead');
const notes = ref('');
const notQualifiedReason = ref('');
const firstFollowUpComment = ref('');
const secondFollowUpComment = ref('');
const leadSource = ref<LeadSource>('Meta Ads');
const assignedSalesperson = ref('Laiba Khan');
const nextAction = ref('');
const preferredChannel = ref<ContactChannel>('Cold Call');
const timeline = ref('');

const errorMessage = ref('');
const isSubmitting = ref(false);

function syncWhatsAppWithPhone() {
  whatsAppNumber.value = phoneNumber.value;
}

function handlePhoneBlur() {
  if (!whatsAppNumber.value && phoneNumber.value) {
    syncWhatsAppWithPhone();
  }
}

const assignableSalespersons = computed(() => {
  return store.salespersons.filter(sp => sp.role !== 'SuperAdmin' && sp.name.toLowerCase() !== 'superadmin');
});

const duplicateMatch = computed(() => {
  return store.findDuplicateLead(phoneNumber.value, whatsAppNumber.value, email.value);
});

function parseBudgetToNumber(val: string | number): number {
  if (typeof val === 'number' && !isNaN(val)) return val;
  const cleaned = String(val || '').replace(/[^0-9.]/g, '');
  const num = Number(cleaned);
  return isNaN(num) ? 0 : num;
}

function resetForm() {
  dateLeadAdded.value = getTodayString();
  name.value = '';
  companyName.value = '';
  phoneNumber.value = '';
  whatsAppNumber.value = '';
  email.value = '';
  projectLocation.value = '';
  areaSize.value = '';
  serviceRequired.value = '';
  projectType.value = 'Commercial';
  budgetRange.value = '';
  dealValue.value = '';
  priority.value = 'Hot';
  nextFollowUpDate.value = '';
  nextFollowUpTime.value = '';
  stage.value = 'New Lead';
  notes.value = '';
  notQualifiedReason.value = '';
  firstFollowUpComment.value = '';
  secondFollowUpComment.value = '';
  leadSource.value = 'Meta Ads';
  nextAction.value = '';
  timeline.value = '';
  errorMessage.value = '';
}

function closeCreateModal() {
  resetForm();
  store.isCreateLeadModalOpen = false;
}

function openExistingDuplicate() {
  if (!duplicateMatch.value) return;
  const dupId = duplicateMatch.value.id;
  closeCreateModal();
  store.openLeadDetail(dupId);
}

async function handleCreateLead() {
  errorMessage.value = '';

  // Block duplicate phone, WhatsApp, or email if entered
  if (duplicateMatch.value) {
    errorMessage.value = `Duplicate lead already exists: "${duplicateMatch.value.name}" (${duplicateMatch.value.phoneNumber || duplicateMatch.value.email}).`;
    return;
  }

  let finalRep = (assignedSalesperson.value || '').trim();
  if (!finalRep || finalRep.toLowerCase() === 'superadmin') {
    finalRep = assignableSalespersons.value[0]?.name || 'Laiba Khan';
  } else if (finalRep.toLowerCase().includes('laiba')) {
    finalRep = 'Laiba Khan';
  }

  const numericBudget = parseBudgetToNumber(dealValue.value || budgetRange.value);

  isSubmitting.value = true;
  try {
    await store.addLead({
      dateLeadAdded: dateLeadAdded.value || getTodayString(),
      name: name.value.trim() || 'Unnamed Lead',
      companyName: companyName.value.trim(),
      phoneNumber: phoneNumber.value.trim(),
      whatsAppNumber: whatsAppNumber.value.trim() || phoneNumber.value.trim(),
      email: email.value.trim(),
      city: projectLocation.value.trim(),
      projectLocation: projectLocation.value.trim(),
      areaSize: areaSize.value.trim(),
      serviceRequired: serviceRequired.value.trim(),
      projectType: projectType.value,
      budgetRange: budgetRange.value.trim(),
      dealValue: numericBudget,
      timeline: timeline.value.trim(),
      leadSource: leadSource.value,
      stage: stage.value,
      priority: priority.value,
      notQualifiedReason: notQualifiedReason.value.trim(),
      assignedSalesperson: finalRep,
      territory: projectLocation.value.trim() || 'Pakistan',
      notes: notes.value.trim(),
      firstFollowUpComment: firstFollowUpComment.value.trim(),
      secondFollowUpComment: secondFollowUpComment.value.trim(),
      nextAction: nextAction.value.trim(),
      nextFollowUpDate: nextFollowUpDate.value,
      nextFollowUpTime: nextFollowUpTime.value,
      preferredChannel: preferredChannel.value
    });

    resetForm();
    store.isCreateLeadModalOpen = false;
  } catch (err: any) {
    errorMessage.value = err.message || 'Database connection unavailable. Unable to persist lead.';
  } finally {
    isSubmitting.value = false;
  }
}

watch(() => store.isCreateLeadModalOpen, (isOpen) => {
  if (isOpen) {
    const defaultRep = assignableSalespersons.value[0]?.name || 'Laiba Khan';
    if (store.currentSalesperson && store.currentSalesperson.toLowerCase() !== 'superadmin') {
      assignedSalesperson.value = store.currentSalesperson;
    } else {
      assignedSalesperson.value = defaultRep;
    }
    errorMessage.value = '';
  }
});
</script>

<template>
  <div
    v-if="store.isCreateLeadModalOpen"
    @click.self="closeCreateModal"
    class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
  >
    <div class="bg-[#0D0D12] border border-red-900/40 rounded-2xl sm:rounded-3xl shadow-[0_25px_70px_-15px_rgba(0,0,0,0.95)] max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden relative">

      <!-- Header -->
      <div class="theme-dark-surface px-5 sm:px-6 py-4 border-b border-red-900/40 bg-gradient-to-r from-[#3D060E] via-[#6B0B18] to-[#120406] text-white flex items-center justify-between flex-shrink-0">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-black/40 border border-white/15 flex items-center justify-center text-red-400 shadow-sm">
            <UserPlus class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm sm:text-base font-bold flex items-center gap-2">
              <span>Add New Lead Entry</span>
              <span class="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-black/40 text-red-200 border border-white/15">All Fields Optional</span>
            </h3>
            <p class="text-xs text-red-100/75">Fill in whichever details you have — no fields are compulsory</p>
          </div>
        </div>

        <button
          type="button"
          @click="closeCreateModal"
          class="p-2 rounded-xl text-red-200/70 hover:text-white hover:bg-black/40 transition-colors"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Form Body (Scrollable) -->
      <form @submit.prevent="handleCreateLead" class="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
        <!-- Error Banner -->
        <div
          v-if="errorMessage"
          class="p-3 rounded-xl bg-red-950/60 border border-red-700/70 text-red-200 flex items-center gap-2"
        >
          <AlertCircle class="w-4 h-4 text-red-400 flex-shrink-0" />
          <span>{{ errorMessage }}</span>
        </div>

        <!-- Live Duplicate Lead Warning Banner -->
        <div
          v-if="duplicateMatch"
          class="p-3.5 rounded-xl bg-red-950/50 border border-red-600/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
        >
          <div class="flex items-start gap-2.5 text-red-200">
            <AlertCircle class="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <div class="font-bold text-xs">Duplicate Lead Detected</div>
              <div class="text-[11px] font-medium text-red-200/80">
                Matches existing lead <strong>{{ duplicateMatch.name }}</strong>
                ({{ duplicateMatch.phoneNumber || duplicateMatch.email }} • {{ duplicateMatch.stage }}).
              </div>
            </div>
          </div>
          <button
            type="button"
            @click="openExistingDuplicate"
            class="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] flex-shrink-0 transition-colors"
          >
            Open Existing Lead
          </button>
        </div>

        <!-- Section 1: Core Lead Sheet Entry (Matches ShortLeadsTable) -->
        <div class="space-y-3">
          <h4 class="font-extrabold uppercase tracking-wider text-red-400 text-[11px] pb-1 border-b border-white/[0.08]">
            1. Lead Sheet Details
          </h4>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <!-- IN Date -->
            <div>
              <label class="block font-bold text-zinc-300 mb-1">IN Date</label>
              <input
                v-model="dateLeadAdded"
                type="date"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 transition-all"
              />
            </div>

            <!-- Client Name -->
            <div>
              <label class="block font-bold text-zinc-300 mb-1">Client Name</label>
              <input
                v-model="name"
                type="text"
                placeholder="e.g. Shahid"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 transition-all"
              />
            </div>

            <!-- Phone / WhatsApp -->
            <div>
              <div class="flex items-center justify-between mb-1">
                <label class="font-bold text-zinc-300">Phone / WhatsApp</label>
                <button
                  type="button"
                  @click="syncWhatsAppWithPhone"
                  class="text-[10px] text-emerald-400 hover:underline font-bold"
                >
                  Sync WA
                </button>
              </div>
              <input
                v-model="phoneNumber"
                @blur="handlePhoneBlur"
                type="text"
                placeholder="e.g. 92 322 5581225"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 transition-all"
              />
            </div>

            <!-- Location / Area -->
            <div>
              <label class="block font-bold text-zinc-300 mb-1">Location / Area</label>
              <input
                v-model="projectLocation"
                type="text"
                placeholder="e.g. Gujranwala / DHA Lahore"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 transition-all"
              />
            </div>

            <!-- Service Required -->
            <div>
              <label class="block font-bold text-zinc-300 mb-1">Service Required</label>
              <input
                v-model="serviceRequired"
                type="text"
                placeholder="e.g. Commercial | 4 Marla / Interior"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 transition-all"
              />
            </div>

            <!-- Budget (PKR) -->
            <div>
              <label class="block font-bold text-zinc-300 mb-1">Budget (PKR)</label>
              <input
                v-model="budgetRange"
                type="text"
                placeholder="e.g. 1.5M / 2000000"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 transition-all"
              />
            </div>

            <!-- Lead Priority -->
            <div>
              <label class="block font-bold text-zinc-300 mb-1">Lead Priority</label>
              <select
                v-model="priority"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 cursor-pointer"
              >
                <option value="Hot">🔥 Hot</option>
                <option value="Warm">🟡 Warm</option>
                <option value="Cold">🔵 Cold</option>
                <option value="Not Qualified">⚫ Not Qualified</option>
              </select>
            </div>

            <!-- Follow-up Date -->
            <div>
              <label class="block font-bold text-zinc-300 mb-1">Follow-up Date</label>
              <input
                v-model="nextFollowUpDate"
                type="date"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 transition-all"
              />
            </div>

            <!-- Lead Status -->
            <div>
              <label class="block font-bold text-zinc-300 mb-1">Lead Status</label>
              <select
                v-model="stage"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 cursor-pointer"
              >
                <option v-for="s in allStages" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Section 2: Requirements & Follow-up Comments -->
        <div class="space-y-3 pt-3 border-t border-white/[0.08]">
          <h4 class="font-extrabold uppercase tracking-wider text-red-400 text-[11px] pb-1 border-b border-white/[0.08]">
            2. Requirements & Follow-up Comments
          </h4>

          <div>
            <label class="block font-bold text-zinc-300 mb-1">Requirements / NOT Qualified Reason</label>
            <textarea
              v-model="notes"
              rows="2"
              placeholder="Client requirements or reason if Not Qualified..."
              class="w-full bg-[#14141B] border border-white/10 rounded-xl p-3 text-xs text-white placeholder-zinc-500 font-medium focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 transition-all"
            ></textarea>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block font-bold text-zinc-300 mb-1">1ST Follow-up Comment</label>
              <textarea
                v-model="firstFollowUpComment"
                rows="2"
                placeholder="e.g. tomorrow call with sir mohsin | Source: ..."
                class="w-full bg-[#14141B] border border-white/10 rounded-xl p-3 text-xs text-white placeholder-zinc-500 font-medium focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 transition-all"
              ></textarea>
            </div>

            <div>
              <label class="block font-bold text-zinc-300 mb-1">2nd Follow-up Comment</label>
              <textarea
                v-model="secondFollowUpComment"
                rows="2"
                placeholder="e.g. execution (date: ...)"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl p-3 text-xs text-white placeholder-zinc-500 font-medium focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 transition-all"
              ></textarea>
            </div>
          </div>
        </div>

        <!-- Section 3: Additional Optional Details -->
        <div class="space-y-3 pt-3 border-t border-white/[0.08]">
          <h4 class="font-extrabold uppercase tracking-wider text-zinc-400 text-[11px] pb-1 border-b border-white/[0.08]">
            3. Optional Details (Company, Source, Rep)
          </h4>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label class="block font-bold text-zinc-400 mb-1">Company / Org</label>
              <input
                v-model="companyName"
                type="text"
                placeholder="Optional"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-medium focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              />
            </div>

            <div>
              <label class="block font-bold text-zinc-400 mb-1">WhatsApp Number</label>
              <input
                v-model="whatsAppNumber"
                type="text"
                placeholder="Same as phone if blank"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-mono font-medium focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              />
            </div>

            <div>
              <label class="block font-bold text-zinc-400 mb-1">Email Address</label>
              <input
                v-model="email"
                type="email"
                placeholder="Optional"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-medium focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              />
            </div>

            <div>
              <label class="block font-bold text-zinc-400 mb-1">Lead Source</label>
              <select
                v-model="leadSource"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-semibold cursor-pointer"
              >
                <option v-for="src in allSources" :key="src" :value="src">{{ src }}</option>
              </select>
            </div>

            <div>
              <label class="block font-bold text-zinc-400 mb-1">Assigned Sales Rep</label>
              <select
                v-model="assignedSalesperson"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-semibold cursor-pointer"
              >
                <option v-for="sp in assignableSalespersons" :key="sp.id" :value="sp.name">
                  {{ sp.name }}
                </option>
              </select>
            </div>

            <div>
              <label class="block font-bold text-zinc-400 mb-1">Follow-up Time</label>
              <input
                v-model="nextFollowUpTime"
                type="time"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              />
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-3 flex-shrink-0">
          <button
            type="button"
            @click="closeCreateModal"
            class="px-4 py-2.5 rounded-xl font-bold bg-[#14141B] border border-white/10 text-zinc-300 hover:bg-white/[0.08] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="isSubmitting"
            class="px-6 py-2.5 rounded-xl font-bold bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white shadow-lg shadow-red-700/35 flex items-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            <UserPlus class="w-4 h-4" />
            <span>{{ isSubmitting ? 'Saving Lead...' : 'Save Lead Entry' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
