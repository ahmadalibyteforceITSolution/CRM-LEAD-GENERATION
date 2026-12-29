<script setup lang="ts">
import { ref } from 'vue';
import { useCRMStore } from '@/stores/crmStore';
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
  AlertCircle
} from 'lucide-vue-next';

const store = useCRMStore();

const name = ref('');
const email = ref('');
const password = ref('');
const role = ref('Sales Operations Manager');
const companyName = ref('Spaces & Places');
const showPassword = ref(false);

const isSubmitting = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

function resetForm() {
  name.value = '';
  email.value = '';
  password.value = '';
  role.value = 'Sales Operations Manager';
  companyName.value = 'Spaces & Places';
  errorMessage.value = '';
  successMessage.value = '';
}

function closeModal() {
  resetForm();
  store.isCreateProfileModalOpen = false;
}

async function handleCreateProfile() {
  errorMessage.value = '';
  successMessage.value = '';

  if (store.currentUser?.role !== 'SuperAdmin') {
    errorMessage.value = 'Permission denied: Only SuperAdmin can create new profiles.';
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
    successMessage.value = `Profile created for ${name.value.trim()} (${email.value.trim()}). They can now sign in with their credentials.`;
    name.value = '';
    email.value = '';
    password.value = '';
  } else {
    errorMessage.value = res.error || 'Failed to create profile.';
  }
}
</script>

<template>
  <div
    v-if="store.isCreateProfileModalOpen && store.currentUser?.role === 'SuperAdmin'"
    @click.self="closeModal"
    class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
  >
    <div class="bg-[#0D0D12] border border-red-900/40 rounded-2xl sm:rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col">
      <!-- Header -->
      <div class="theme-dark-surface px-5 sm:px-6 py-4 border-b border-red-900/40 bg-gradient-to-r from-[#3D060E] via-[#6B0B18] to-[#120406] text-white flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-black/40 border border-white/15 flex items-center justify-center text-red-400">
            <UserPlus class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm sm:text-base font-bold flex items-center gap-2">
              <span>Create Sales Profile</span>
              <span class="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-black/40 text-red-200 border border-white/15">SuperAdmin Only</span>
            </h3>
            <p class="text-xs text-red-100/75">Create a new salesperson account with CRM access</p>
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

      <!-- Form -->
      <form @submit.prevent="handleCreateProfile" class="p-5 sm:p-6 space-y-4 text-xs">
        <div v-if="errorMessage" class="p-3 rounded-xl bg-red-950/60 border border-red-700/70 text-red-200 flex items-center gap-2">
          <AlertCircle class="w-4 h-4 text-red-400 flex-shrink-0" />
          <span>{{ errorMessage }}</span>
        </div>

        <div v-if="successMessage" class="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/60 text-emerald-300 flex items-center gap-2 font-semibold">
          <CheckCircle2 class="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{{ successMessage }}</span>
        </div>

        <div>
          <label class="block font-bold text-zinc-300 mb-1">Full Name</label>
          <div class="relative">
            <User class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="name"
              type="text"
              placeholder="e.g. Ayesha Ahmed"
              required
              class="w-full bg-[#14141B] border border-white/10 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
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
              class="w-full bg-[#14141B] border border-white/10 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
            />
          </div>
        </div>

        <div>
          <label class="block font-bold text-zinc-300 mb-1">Login Password</label>
          <div class="relative">
            <Lock class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="Min 6 characters"
              required
              class="w-full bg-[#14141B] border border-white/10 rounded-xl pl-9 pr-9 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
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

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-zinc-300 mb-1">Sales Role</label>
            <div class="relative">
              <Briefcase class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <select
                v-model="role"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              >
                <option value="Sales Operations Manager">Sales Operations Manager</option>
                <option value="Senior SDR / Closer">Senior SDR / Closer</option>
                <option value="Account Executive">Account Executive</option>
                <option value="Lead Generation Specialist">Lead Generation Specialist</option>
                <option value="Sales Representative">Sales Representative</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block font-bold text-zinc-300 mb-1">Company / Agency</label>
            <div class="relative">
              <Building class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                v-model="companyName"
                type="text"
                placeholder="e.g. Spaces & Places"
                class="w-full bg-[#14141B] border border-white/10 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500"
              />
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2.5">
          <button
            type="button"
            @click="closeModal"
            class="px-4 py-2 rounded-xl font-bold bg-[#14141B] border border-white/10 text-zinc-300 hover:bg-white/[0.08] transition-colors"
          >
            Close
          </button>
          <button
            type="submit"
            :disabled="isSubmitting"
            class="px-5 py-2 rounded-xl font-bold bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white shadow-lg shadow-red-700/35 flex items-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            <UserPlus class="w-4 h-4" />
            <span>{{ isSubmitting ? 'Creating Profile...' : 'Create Profile' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
