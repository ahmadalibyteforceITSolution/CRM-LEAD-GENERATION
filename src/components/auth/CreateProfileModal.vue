<script setup lang="ts">
import { ref, computed } from 'vue';
import { useCRMStore } from '@/stores/crmStore';
import { Salesperson } from '@/types/crm';
import {
  UserPlus,
  X,
  User,
  Mail,
  Lock,
  Building,
  Briefcase,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Trash2,
  Users,
  Save
} from 'lucide-vue-next';

const store = useCRMStore();

const editingRep = ref<Salesperson | null>(null);
const name = ref('');
const email = ref('');
const password = ref('');
const role = ref('Sales Operations Manager');
const companyName = ref('Spaces & Places');
const showPassword = ref(false);

const isSubmitting = ref(false);
const deletingId = ref<string | null>(null);
const confirmDeleteId = ref<string | null>(null);
const errorMessage = ref('');
const successMessage = ref('');

const teamList = computed(() => {
  return store.salespersons.filter(sp => sp.role !== 'SuperAdmin' && sp.name.toLowerCase() !== 'superadmin');
});

function startCreateNew() {
  editingRep.value = null;
  name.value = '';
  email.value = '';
  password.value = '';
  role.value = 'Sales Operations Manager';
  companyName.value = 'Spaces & Places';
  errorMessage.value = '';
  successMessage.value = '';
}

function startEditRep(rep: Salesperson) {
  editingRep.value = rep;
  name.value = rep.name;
  email.value = rep.email;
  password.value = '';
  role.value = rep.role || 'Sales Operations Manager';
  companyName.value = 'Spaces & Places';
  errorMessage.value = '';
  successMessage.value = '';
  confirmDeleteId.value = null;
}

function closeModal() {
  startCreateNew();
  confirmDeleteId.value = null;
  store.isCreateProfileModalOpen = false;
}

async function handleSubmit() {
  errorMessage.value = '';
  successMessage.value = '';

  if (store.currentUser?.role !== 'SuperAdmin') {
    errorMessage.value = 'Permission denied: Only SuperAdmin can manage profiles.';
    return;
  }
  if (!name.value.trim()) {
    errorMessage.value = 'Please enter full name.';
    return;
  }
  if (!email.value.trim() || !email.value.includes('@')) {
    errorMessage.value = 'Please enter a valid email address.';
    return;
  }

  if (editingRep.value) {
    if (password.value && password.value.length < 6) {
      errorMessage.value = 'New password must be at least 6 characters (or leave blank to keep current).';
      return;
    }
    isSubmitting.value = true;
    const res = await store.updateSalesProfile(editingRep.value.id, {
      name: name.value.trim(),
      email: email.value.trim(),
      role: role.value,
      companyName: companyName.value.trim() || 'Spaces & Places',
      ...(password.value.trim() ? { password: password.value.trim() } : {}),
      previousEmail: editingRep.value.email,
      previousName: editingRep.value.name
    });
    isSubmitting.value = false;

    if (res.success) {
      successMessage.value = `Updated profile for ${name.value.trim()} successfully.`;
      startCreateNew();
    } else {
      errorMessage.value = res.error || 'Failed to update salesperson.';
    }
  } else {
    if (password.value.length < 6) {
      errorMessage.value = 'Password must be at least 6 characters.';
      return;
    }
    isSubmitting.value = true;
    const res = await store.createSalesProfile({
      name: name.value.trim(),
      email: email.value.trim(),
      password: password.value,
      role: role.value,
      companyName: companyName.value.trim() || 'Spaces & Places'
    });
    isSubmitting.value = false;

    if (res.success) {
      successMessage.value = `Login created for ${name.value.trim()} (${email.value.trim()}). They can now sign in.`;
      name.value = '';
      email.value = '';
      password.value = '';
    } else {
      errorMessage.value = res.error || 'Failed to create profile.';
    }
  }
}

async function handleDeleteRep(rep: Salesperson) {
  errorMessage.value = '';
  successMessage.value = '';
  deletingId.value = rep.id;
  const res = await store.deleteSalesProfile(rep.id, rep.email);
  deletingId.value = null;
  confirmDeleteId.value = null;

  if (res.success) {
    successMessage.value = `Deleted salesperson "${rep.name}" and revoked their login.`;
    if (editingRep.value?.id === rep.id) {
      startCreateNew();
    }
  } else {
    errorMessage.value = res.error || 'Failed to delete salesperson.';
  }
}
</script>

<template>
  <div
    v-if="store.isCreateProfileModalOpen && store.currentUser?.role === 'SuperAdmin'"
    @click.self="closeModal"
    class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
  >
    <div class="bg-[#0D0D12] border border-red-900/40 rounded-2xl sm:rounded-3xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-hidden flex flex-col">
      <!-- Header -->
      <div class="theme-dark-surface px-5 sm:px-6 py-4 border-b border-red-900/40 bg-gradient-to-r from-[#3D060E] via-[#6B0B18] to-[#120406] text-white flex items-center justify-between flex-shrink-0">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-black/40 border border-white/15 flex items-center justify-center text-red-400">
            <Users class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm sm:text-base font-bold flex items-center gap-2">
              <span>{{ editingRep ? 'Edit Salesperson Profile' : 'Manage Sales Logins & Profiles' }}</span>
              <span class="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-black/40 text-red-200 border border-white/15">SuperAdmin Only</span>
            </h3>
            <p class="text-xs text-red-100/75">Create, edit, or delete salesperson accounts & login credentials</p>
          </div>
        </div>

        <button
          type="button"
          @click="closeModal"
          class="p-2 rounded-xl text-red-200/70 hover:text-white hover:bg-black/40 transition-colors"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Scrollable Body -->
      <div class="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 text-xs">
        <div v-if="errorMessage" class="p-3 rounded-xl bg-red-950/60 border border-red-700/70 text-red-200 flex items-center gap-2">
          <AlertCircle class="w-4 h-4 text-red-400 flex-shrink-0" />
          <span>{{ errorMessage }}</span>
        </div>

        <div v-if="successMessage" class="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/60 text-emerald-300 flex items-center gap-2 font-semibold">
          <CheckCircle2 class="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{{ successMessage }}</span>
        </div>

        <!-- Create / Edit Form -->
        <form @submit.prevent="handleSubmit" class="p-4 rounded-2xl bg-[#13131A] border border-white/10 space-y-3.5">
          <div class="flex items-center justify-between pb-2 border-b border-white/[0.08]">
            <span class="font-extrabold uppercase tracking-wider text-[11px] text-red-400">
              {{ editingRep ? `Editing: ${editingRep.name}` : 'Create New Salesperson Login' }}
            </span>
            <button
              v-if="editingRep"
              type="button"
              @click="startCreateNew"
              class="text-[11px] text-zinc-400 hover:text-white underline font-semibold"
            >
              Cancel Edit
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-zinc-300 mb-1">Full Name</label>
              <div class="relative">
                <User class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  v-model="name"
                  type="text"
                  placeholder="e.g. Ayesha Ahmed"
                  required
                  class="w-full bg-[#0D0D12] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
                />
              </div>
            </div>

            <div>
              <label class="block font-bold text-zinc-300 mb-1">Work Email Address</label>
              <div class="relative">
                <Mail class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  v-model="email"
                  type="email"
                  placeholder="salesperson@company.com"
                  required
                  class="w-full bg-[#0D0D12] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
                />
              </div>
            </div>

            <div>
              <label class="block font-bold text-zinc-300 mb-1">
                {{ editingRep ? 'New Password (optional)' : 'Login Password' }}
              </label>
              <div class="relative">
                <Lock class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  :placeholder="editingRep ? 'Leave blank to keep current' : 'Min 6 characters'"
                  :required="!editingRep"
                  class="w-full bg-[#0D0D12] border border-white/10 rounded-xl pl-9 pr-9 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
                />
                <button
                  type="button"
                  @click="showPassword = !showPassword"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                >
                  <component :is="showPassword ? EyeOff : Eye" class="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label class="block font-bold text-zinc-300 mb-1">Sales Role</label>
              <div class="relative">
                <Briefcase class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  v-model="role"
                  class="w-full bg-[#0D0D12] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
                >
                  <option value="Sales Operations Manager">Sales Operations Manager</option>
                  <option value="Sales Manager">Sales Manager</option>
                  <option value="Senior SDR / Closer">Senior SDR / Closer</option>
                  <option value="Account Executive">Account Executive</option>
                  <option value="Lead Generation Specialist">Lead Generation Specialist</option>
                  <option value="Sales Representative">Sales Representative</option>
                </select>
              </div>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2">
            <button
              type="submit"
              :disabled="isSubmitting"
              class="px-5 py-2 rounded-xl font-bold bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white shadow-lg shadow-red-700/35 flex items-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <Save v-if="editingRep" class="w-4 h-4" />
              <UserPlus v-else class="w-4 h-4" />
              <span>{{ isSubmitting ? 'Saving...' : (editingRep ? 'Save Changes' : 'Create Profile') }}</span>
            </button>
          </div>
        </form>

        <!-- Existing Sales Team List (Edit / Delete) -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between">
            <h4 class="font-extrabold uppercase tracking-wider text-[11px] text-zinc-400">
              Existing Salespersons & Managers ({{ teamList.length }})
            </h4>
          </div>

          <div class="space-y-2">
            <div
              v-for="rep in teamList"
              :key="rep.id"
              class="p-3 rounded-xl bg-[#13131A] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <img
                  :src="rep.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(rep.name)}`"
                  class="w-8 h-8 rounded-full object-cover border border-red-500/40 flex-shrink-0"
                />
                <div class="min-w-0">
                  <div class="font-bold text-white text-xs truncate">{{ rep.name }}</div>
                  <div class="text-[11px] text-zinc-400 truncate">{{ rep.email }} • <span class="text-red-400 font-semibold">{{ rep.role }}</span></div>
                </div>
              </div>

              <div class="flex items-center gap-1.5 flex-shrink-0">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0D0D12] border border-white/10 text-zinc-300">
                  {{ store.leads.filter(l => (l.assignedSalesperson || '').trim().toLowerCase() === rep.name.trim().toLowerCase()).length }} leads
                </span>

                <button
                  type="button"
                  @click="startEditRep(rep)"
                  class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-950/60 hover:bg-amber-600 text-amber-300 hover:text-white font-bold text-[11px] transition-colors"
                  title="Edit Salesperson"
                >
                  <Pencil class="w-3 h-3" />
                  <span>Edit</span>
                </button>

                <template v-if="confirmDeleteId === rep.id">
                  <button
                    type="button"
                    @click="handleDeleteRep(rep)"
                    :disabled="deletingId === rep.id"
                    class="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] transition-colors disabled:opacity-50"
                  >
                    {{ deletingId === rep.id ? 'Deleting...' : 'Confirm' }}
                  </button>
                  <button
                    type="button"
                    @click="confirmDeleteId = null"
                    class="px-2 py-1.5 rounded-lg bg-[#0D0D12] border border-white/10 text-zinc-400 hover:text-white text-[11px] font-semibold"
                  >
                    Cancel
                  </button>
                </template>
                <button
                  v-else
                  type="button"
                  @click="confirmDeleteId = rep.id"
                  class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-600 text-red-300 hover:text-white font-bold text-[11px] transition-colors"
                  title="Delete Salesperson"
                >
                  <Trash2 class="w-3 h-3" />
                  <span>Delete</span>
                </button>
              </div>
            </div>

            <div v-if="teamList.length === 0" class="text-center py-6 text-zinc-500 text-xs">
              No salespersons created yet. Use the form above to add one.
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
