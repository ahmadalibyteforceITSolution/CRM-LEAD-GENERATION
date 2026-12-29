<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useCRMStore } from '@/stores/crmStore';
import { LeadSource, PipelineStage, LeadPriority, ContactChannel } from '@/types/crm';
import { getTodayString } from '@/utils/dateUtils';
import {
  Pencil,
  X,
  CheckCircle2,
  AlertCircle,
  Save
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

// Form fields — all optional by default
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
const dealValue = ref<number>(0);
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
const territory = ref('');
const timeline = ref('');

const isSaving = ref(false);
const saveSuccess = ref(false);
const saveError = ref('');

const assignableSalespersons = computed(() => {
  return store.salespersons.filter(sp => sp.role !== 'SuperAdmin' && sp.name.toLowerCase() !== 'superadmin');
});

watch(
  () => store.isEditLeadModalOpen,
  (isOpen) => {
    if (isOpen && store.editingLead) {
      const l = store.editingLead;
      dateLeadAdded.value = l.dateLeadAdded || getTodayString();
      name.value = l.name || '';
      companyName.value = l.companyName || '';
      phoneNumber.value = l.phoneNumber || '';
      whatsAppNumber.value = l.whatsAppNumber || '';
      email.value = l.email || '';
      projectLocation.value = l.projectLocation || l.city || '';
      areaSize.value = l.areaSize || '';
      serviceRequired.value = l.serviceRequired || '';
      projectType.value = l.projectType || 'Commercial';
      budgetRange.value = l.budgetRange || '';
      dealValue.value = l.dealValue || 0;
      priority.value = l.priority || 'Warm';
      nextFollowUpDate.value = l.nextFollowUpDate || '';
      nextFollowUpTime.value = l.nextFollowUpTime || '';
      stage.value = l.stage || 'New Lead';
      notes.value = l.notes || '';
      notQualifiedReason.value = l.notQualifiedReason || '';
      firstFollowUpComment.value = l.firstFollowUpComment || '';
      secondFollowUpComment.value = l.secondFollowUpComment || '';
      leadSource.value = l.leadSource || 'Meta Ads';
      assignedSalesperson.value = (l.assignedSalesperson && l.assignedSalesperson.toLowerCase() !== 'superadmin') ? l.assignedSalesperson : 'Laiba Khan';
      nextAction.value = l.nextAction || '';
      preferredChannel.value = l.preferredChannel || 'Cold Call';
      territory.value = l.territory || l.projectLocation || l.city || '';
      timeline.value = l.timeline || '';

      saveError.value = '';
      saveSuccess.value = false;
    }
  },
  { immediate: true }
);

function syncWhatsAppWithPhone() {
  whatsAppNumber.value = phoneNumber.value;
}

function closeModal() {
  store.isEditLeadModalOpen = false;
}

async function handleSaveLead() {
  const leadId = store.editingLeadId;
  if (!leadId) return;

  isSaving.value = true;
  saveError.value = '';

  try {
    let rep = assignedSalesperson.value.trim();
    if (!rep || rep.toLowerCase() === 'superadmin') {
      rep = 'Laiba Khan';
    }

    await store.updateLead(leadId, {
      dateLeadAdded: dateLeadAdded.value,
      name: name.value.trim() || 'Unnamed Lead',
      companyName: companyName.value.trim(),
      phoneNumber: phoneNumber.value.trim(),
      whatsAppNumber: whatsAppNumber.value.trim(),
      email: email.value.trim(),
      projectLocation: projectLocation.value.trim(),
      city: projectLocation.value.trim(),
      areaSize: areaSize.value.trim(),
      serviceRequired: serviceRequired.value.trim(),
      projectType: projectType.value,
      budgetRange: budgetRange.value.trim(),
      dealValue: Number(dealValue.value) || 0,
      timeline: timeline.value.trim(),
      stage: stage.value,
      priority: priority.value,
      notQualifiedReason: notQualifiedReason.value.trim(),
      assignedSalesperson: rep,
      currentOwner: rep,
      nextFollowUpOwner: rep,
      leadSource: leadSource.value,
      territory: territory.value.trim() || projectLocation.value.trim(),
      notes: notes.value.trim(),
      firstFollowUpComment: firstFollowUpComment.value.trim(),
      secondFollowUpComment: secondFollowUpComment.value.trim(),
      nextAction: nextAction.value.trim(),
      nextFollowUpDate: nextFollowUpDate.value,
      nextFollowUpTime: nextFollowUpTime.value,
      preferredChannel: preferredChannel.value
    });

    saveSuccess.value = true;
    setTimeout(() => {
      saveSuccess.value = false;
      closeModal();
    }, 450);
  } catch (err: any) {
    saveError.value = err.message || 'Failed to save lead updates.';
  } finally {
    isSaving.value = false;
  }
}
</script>

<template>
  <div
    v-if="store.isEditLeadModalOpen && store.editingLead"
    class="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
    @click.self="closeModal"
  >
    <div class="bg-[#0D0D12] border border-red-900/40 rounded-2xl sm:rounded-3xl shadow-[0_25px_70px_-15px_rgba(0,0,0,0.95)] w-full max-w-3xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh] relative">

      <!-- Modal Header -->
      <div class="theme-dark-surface px-5 sm:px-6 py-4 border-b border-red-900/40 flex items-center justify-between bg-gradient-to-r from-[#3D060E] via-[#6B0B18] to-[#120406] text-white flex-shrink-0">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-black/40 border border-white/15 text-red-400 flex items-center justify-center shadow-sm flex-shrink-0">
            <Pencil class="w-5 h-5" />
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h2 class="text-base sm:text-lg font-bold text-white">Edit Lead Entry</h2>
              <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-black/40 text-red-200 border border-white/15">
                {{ store.editingLead.id }}
              </span>
            </div>
            <p class="text-xs text-red-100/75">Edit any field and save immediately to MongoDB</p>
          </div>
        </div>

        <button
          @click="closeModal"
          class="p-2 rounded-xl text-red-200/70 hover:text-white hover:bg-black/40 transition-colors"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Form Body -->
      <form @submit.prevent="handleSaveLead" class="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
        <div v-if="saveError" class="p-3 rounded-xl bg-red-950/60 border border-red-700/70 flex items-center gap-2 text-red-200 text-xs">
          <AlertCircle class="w-4 h-4 flex-shrink-0 text-red-400" />
          <span>{{ saveError }}</span>
        </div>
        <div v-if="saveSuccess" class="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/60 flex items-center gap-2 text-emerald-300 text-xs">
          <CheckCircle2 class="w-4 h-4 flex-shrink-0" />
          <span class="font-bold">Lead updated successfully!</span>
        </div>

        <!-- Section 1: Lead Sheet Details -->
        <div class="space-y-3">
          <h3 class="text-[11px] font-extrabold text-red-400 uppercase tracking-wider pb-1 border-b border-white/[0.08]">
            1. Lead Sheet Details
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label class="block font-bold text-zinc-300 mb-1">IN Date</label>
              <input
                v-model="dateLeadAdded"
                type="date"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              />
            </div>

            <div>
              <label class="block font-bold text-zinc-300 mb-1">Client Name</label>
              <input
                v-model="name"
                type="text"
                placeholder="Client Name"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              />
            </div>

            <div>
              <div class="flex items-center justify-between mb-1">
                <label class="font-bold text-zinc-300">Phone / WhatsApp</label>
                <button type="button" @click="syncWhatsAppWithPhone" class="text-[10px] text-emerald-400 hover:underline font-bold">
                  Sync WA
                </button>
              </div>
              <input
                v-model="phoneNumber"
                type="text"
                placeholder="Phone Number"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              />
            </div>

            <div>
              <label class="block font-bold text-zinc-300 mb-1">Location / Area</label>
              <input
                v-model="projectLocation"
                type="text"
                placeholder="City / Area"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              />
            </div>

            <div>
              <label class="block font-bold text-zinc-300 mb-1">Service Required</label>
              <input
                v-model="serviceRequired"
                type="text"
                placeholder="e.g. Commercial | 4 Marla"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              />
            </div>

            <div>
              <label class="block font-bold text-zinc-300 mb-1">Budget (PKR)</label>
              <input
                v-model="budgetRange"
                type="text"
                placeholder="e.g. 1.5M"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              />
            </div>

            <div>
              <label class="block font-bold text-zinc-300 mb-1">Lead Priority</label>
              <select
                v-model="priority"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-semibold cursor-pointer"
              >
                <option value="Hot">🔥 Hot</option>
                <option value="Warm">🟡 Warm</option>
                <option value="Cold">🔵 Cold</option>
                <option value="Not Qualified">⚫ Not Qualified</option>
              </select>
            </div>

            <div>
              <label class="block font-bold text-zinc-300 mb-1">Follow-up Date</label>
              <input
                v-model="nextFollowUpDate"
                type="date"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-semibold focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              />
            </div>

            <div>
              <label class="block font-bold text-zinc-300 mb-1">Lead Status</label>
              <select
                v-model="stage"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-semibold cursor-pointer"
              >
                <option v-for="stg in allStages" :key="stg" :value="stg">{{ stg }}</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Section 2: Requirements & Follow-up Comments -->
        <div class="space-y-3 pt-3 border-t border-white/[0.08]">
          <h3 class="text-[11px] font-extrabold text-red-400 uppercase tracking-wider pb-1 border-b border-white/[0.08]">
            2. Requirements & Follow-up Comments
          </h3>

          <div>
            <label class="block font-bold text-zinc-300 mb-1">Requirements / NOT Qualified Reason</label>
            <textarea
              v-model="notes"
              rows="2"
              placeholder="Client requirements or Not Qualified reason..."
              class="w-full bg-[#14141B] border border-white/10 rounded-xl p-3 text-xs text-white placeholder-zinc-500 font-medium focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
            ></textarea>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block font-bold text-zinc-300 mb-1">1ST Follow-up Comment</label>
              <textarea
                v-model="firstFollowUpComment"
                rows="2"
                placeholder="1st follow-up comment..."
                class="w-full bg-[#14141B] border border-white/10 rounded-xl p-3 text-xs text-white placeholder-zinc-500 font-medium focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              ></textarea>
            </div>

            <div>
              <label class="block font-bold text-zinc-300 mb-1">2nd Follow-up Comment</label>
              <textarea
                v-model="secondFollowUpComment"
                rows="2"
                placeholder="2nd follow-up comment..."
                class="w-full bg-[#14141B] border border-white/10 rounded-xl p-3 text-xs text-white placeholder-zinc-500 font-medium focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              ></textarea>
            </div>
          </div>
        </div>

        <!-- Section 3: Additional Details -->
        <div class="space-y-3 pt-3 border-t border-white/[0.08]">
          <h3 class="text-[11px] font-extrabold text-zinc-400 uppercase tracking-wider pb-1 border-b border-white/[0.08]">
            3. Additional Details
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label class="block font-bold text-zinc-400 mb-1">Company / Org</label>
              <input
                v-model="companyName"
                type="text"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-medium"
              />
            </div>

            <div>
              <label class="block font-bold text-zinc-400 mb-1">WhatsApp Number</label>
              <input
                v-model="whatsAppNumber"
                type="text"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono font-medium"
              />
            </div>

            <div>
              <label class="block font-bold text-zinc-400 mb-1">Email</label>
              <input
                v-model="email"
                type="email"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-medium"
              />
            </div>

            <div>
              <label class="block font-bold text-zinc-400 mb-1">Deal Value (PKR)</label>
              <input
                v-model.number="dealValue"
                type="number"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono font-medium"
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
          </div>
        </div>

        <!-- Modal Footer Actions -->
        <div class="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-2.5">
          <button
            type="button"
            @click="closeModal"
            class="px-4 py-2.5 rounded-xl border border-white/10 bg-[#14141B] hover:bg-white/[0.08] text-zinc-300 text-xs font-bold transition-colors"
          >
            Cancel
          </button>

          <button
            type="submit"
            :disabled="isSaving"
            class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-red-700/35 transition-all active:scale-[0.98]"
          >
            <Save class="w-4 h-4" />
            <span>{{ isSaving ? 'Saving Changes...' : 'Save Changes' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
