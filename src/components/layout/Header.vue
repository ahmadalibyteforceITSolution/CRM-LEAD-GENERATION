<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useCRMStore } from '@/stores/crmStore';
import {
  Search,
  Plus,
  PhoneCall,
  MessageSquare,
  FileSpreadsheet,
  Bell,
  UserCheck,
  Flame,
  RotateCcw,
  Sparkles,
  LogOut,
  Sun,
  Moon
} from 'lucide-vue-next';
import { currentTheme, toggleTheme } from '@/utils/theme';

const store = useCRMStore();

const isUserMenuOpen = ref(false);
const isBellMenuOpen = ref(false);
const bellContainerRef = ref<HTMLElement | null>(null);
const userContainerRef = ref<HTMLElement | null>(null);

function toggleBellMenu() {
  isBellMenuOpen.value = !isBellMenuOpen.value;
  if (isBellMenuOpen.value) isUserMenuOpen.value = false;
}

function toggleUserMenu() {
  isUserMenuOpen.value = !isUserMenuOpen.value;
  if (isUserMenuOpen.value) isBellMenuOpen.value = false;
}

function handleDocumentClick(event: MouseEvent) {
  const target = event.target as Node;
  if (isBellMenuOpen.value && bellContainerRef.value && !bellContainerRef.value.contains(target)) {
    isBellMenuOpen.value = false;
  }
  if (isUserMenuOpen.value && userContainerRef.value && !userContainerRef.value.contains(target)) {
    isUserMenuOpen.value = false;
  }
}

function handleHeaderKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    isBellMenuOpen.value = false;
    isUserMenuOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick);
  window.addEventListener('keydown', handleHeaderKeydown);
});

onUnmounted(() => {
  document.removeEventListener('click', handleDocumentClick);
  window.removeEventListener('keydown', handleHeaderKeydown);
});

const urgentRemindersCount = computed(() => {
  return store.queueOverdueFollowUps.length + store.queueFollowUpsDueToday.length;
});

function handleOpenNewLead() {
  store.isCreateLeadModalOpen = true;
}

function handleSearchInput() {
  if (store.searchQuery.trim().length > 0 && store.currentView !== 'table' && store.currentView !== 'kanban') {
    store.currentView = 'table';
  }
}

function handleOpenImportExport() {
  store.isImportExportModalOpen = true;
}

function handleRefreshDB() {
  store.fetchAllFromDB();
}
</script>

<template>
  <header class="border-b border-white/[0.08] bg-[#0A0A0D]/95 backdrop-blur-xl px-3 sm:px-5 py-2 sm:py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2 lg:gap-3 sticky top-0 z-20">
    <!-- ROW 1 on Mobile/Tablet / Left side on Desktop: Brand & Mobile Add Lead -->
    <div class="flex items-center justify-between lg:justify-start gap-2 lg:gap-3 w-full lg:w-auto flex-shrink-0">
      <div class="flex items-center gap-2 sm:gap-2.5 min-w-0">
        <!-- Mobile Sidebar Toggle -->
        <button
          @click="store.isMobileSidebarOpen = !store.isMobileSidebarOpen"
          class="lg:hidden p-1.5 rounded-xl text-zinc-300 hover:bg-white/[0.06] border border-white/10 flex-shrink-0"
          title="Toggle Menu"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
          </svg>
        </button>

        <!-- Brand Icon -->
        <div class="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-red-700 to-red-500 flex items-center justify-center text-white shadow-md shadow-red-600/35 flex-shrink-0">
          <Sparkles class="w-4 h-4" />
        </div>

        <!-- Brand Name & Badges -->
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="font-extrabold text-white tracking-tight text-sm sm:text-base whitespace-nowrap">Nex<span class="text-red-500">Leads</span></span>
          <span class="text-[9px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-red-600/20 text-red-400 border border-red-500/30 whitespace-nowrap">PRO</span>
          <span class="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-950/70 text-emerald-300 border border-emerald-500/30 whitespace-nowrap">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>DB Active</span>
          </span>
        </div>
      </div>

      <!-- Add Lead CTA button on Mobile/Tablet (top row) -->
      <button
        @click="handleOpenNewLead"
        class="lg:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white shadow-md shadow-red-600/30 active:scale-95 transition-all flex-shrink-0"
      >
        <Plus class="w-3.5 h-3.5 stroke-[2.5]" />
        <span>Add Lead</span>
      </button>
    </div>

    <!-- Search Input (Middle) -->
    <div class="relative flex-1 min-w-0 lg:min-w-[180px] lg:max-w-md w-full">
      <Search class="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
      <input
        v-model="store.searchQuery"
        @input="handleSearchInput"
        @keydown.enter.prevent
        type="text"
        placeholder="Search leads, company, rep, phone, notes..."
        class="w-full bg-[#13131A] border border-white/10 rounded-xl pl-9 pr-4 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600/35 focus:border-red-500 transition-all"
      />
      <button
        v-if="store.searchQuery"
        @click="store.searchQuery = ''"
        class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-400 hover:text-white px-1"
      >
        Clear
      </button>
    </div>

    <!-- ROW 2 on Mobile/Tablet / Right Controls on Desktop: Rep, Refresh, Bell, CSV, Desktop Add Lead -->
    <div class="flex items-center justify-between lg:justify-end gap-2 w-full lg:w-auto flex-shrink-0 pt-1.5 lg:pt-0 border-t lg:border-t-0 border-white/[0.06]">
      <!-- Active Salesperson Filter -->
      <div class="flex items-center gap-1.5 bg-[#13131A] px-2.5 py-1.5 rounded-xl border border-white/10 flex-shrink-0">
        <UserCheck class="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
        <span class="text-[11px] text-zinc-400 flex-shrink-0">Rep:</span>
        <select
          v-if="store.currentUser?.role === 'SuperAdmin' || store.currentUser?.role === 'Admin'"
          v-model="store.selectedSalespersonFilter"
          class="bg-transparent text-xs font-semibold text-zinc-100 focus:outline-none cursor-pointer min-w-[76px] max-w-[140px]"
        >
          <option value="all">All Reps</option>
          <option v-for="sp in store.salespersons" :key="sp.id" :value="sp.name">
            {{ sp.name }}
          </option>
        </select>
        <span v-else class="text-xs font-bold text-zinc-100 whitespace-nowrap">
          {{ store.currentSalesperson }}
        </span>
      </div>

      <div class="flex items-center gap-1.5 flex-shrink-0">
        <!-- Dark / Light Theme Toggle -->
        <button
          @click="toggleTheme()"
          :title="currentTheme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'"
          class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#13131A] hover:bg-[#1B1B24] text-zinc-200 border border-white/10 hover:border-red-500/40 transition-colors"
        >
          <Sun v-if="currentTheme === 'dark'" class="w-3.5 h-3.5 text-amber-400" />
          <Moon v-else class="w-3.5 h-3.5 text-red-500" />
          <span class="hidden xl:inline">{{ currentTheme === 'dark' ? 'Light' : 'Dark' }}</span>
        </button>

        <!-- Hard Refresh Sync DB -->
        <button
          @click="store.fetchAllFromDB()"
          :disabled="store.isLoading"
          title="Hard Refresh from MongoDB Database"
          class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#13131A] hover:bg-[#1B1B24] text-zinc-200 border border-white/10 hover:border-red-500/40 transition-colors"
        >
          <RotateCcw class="w-3.5 h-3.5 text-red-500" :class="{ 'animate-spin': store.isLoading }" />
          <span class="hidden xl:inline">{{ store.isLoading ? 'Syncing...' : 'Sync DB' }}</span>
        </button>

        <!-- Urgent Reminders Dropdown -->
        <div ref="bellContainerRef" class="relative">
          <button
            @click.stop="toggleBellMenu"
            class="relative p-2 rounded-xl bg-[#13131A] hover:bg-[#1B1B24] text-zinc-300 border border-white/10 hover:border-red-500/40 transition-colors"
            title="Follow-Up Notifications"
          >
            <Bell class="w-4 h-4" />
            <span
              v-if="urgentRemindersCount > 0"
              class="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white rounded-full text-[10px] font-extrabold flex items-center justify-center shadow-sm shadow-red-600/50 animate-bounce"
            >
              {{ urgentRemindersCount }}
            </span>
          </button>

          <!-- Dropdown menu -->
          <div
            v-if="isBellMenuOpen"
            class="absolute right-0 mt-2 w-72 sm:w-80 bg-[#0E0E13] rounded-2xl shadow-2xl border border-white/10 py-3 px-3 z-50 animate-in fade-in slide-in-from-top-2"
          >
            <div class="flex items-center justify-between pb-2 border-b border-white/[0.08]">
              <span class="font-bold text-xs text-white uppercase tracking-wider">Follow-Up Reminders</span>
              <span class="text-[11px] text-zinc-400">{{ urgentRemindersCount }} pending</span>
            </div>

            <div class="mt-2 space-y-1.5 max-h-64 overflow-y-auto pr-1">
              <div
                v-for="lead in store.queueOverdueFollowUps.slice(0, 3)"
                :key="'ov-' + lead.id"
                @click="store.openLeadDetail(lead.id); isBellMenuOpen = false"
                class="p-2 rounded-xl bg-red-950/40 hover:bg-red-950/70 border border-red-800/60 cursor-pointer transition-colors"
              >
                <div class="flex items-center justify-between text-xs">
                  <span class="font-bold text-red-300 truncate">{{ lead.name }}</span>
                  <span class="text-[10px] font-semibold text-red-200 bg-red-600/40 px-1.5 py-0.5 rounded flex-shrink-0">OVERDUE</span>
                </div>
                <p class="text-[11px] text-zinc-400 truncate mt-0.5">{{ lead.nextAction }}</p>
                <div class="text-[10px] text-zinc-500 mt-1">Due: {{ lead.nextFollowUpDate }} {{ lead.nextFollowUpTime }}</div>
              </div>

              <div
                v-for="lead in store.queueFollowUpsDueToday.slice(0, 3)"
                :key="'td-' + lead.id"
                @click="store.openLeadDetail(lead.id); isBellMenuOpen = false"
                class="p-2 rounded-xl bg-amber-950/35 hover:bg-amber-950/60 border border-amber-700/50 cursor-pointer transition-colors"
              >
                <div class="flex items-center justify-between text-xs">
                  <span class="font-bold text-amber-300 truncate">{{ lead.name }}</span>
                  <span class="text-[10px] font-semibold text-amber-200 bg-amber-600/30 px-1.5 py-0.5 rounded flex-shrink-0">TODAY</span>
                </div>
                <p class="text-[11px] text-zinc-400 truncate mt-0.5">{{ lead.nextAction }}</p>
                <div class="text-[10px] text-zinc-500 mt-1">At: {{ lead.nextFollowUpTime }}</div>
              </div>

              <div v-if="urgentRemindersCount === 0" class="text-center py-6 text-xs text-zinc-500">
                🎉 All follow-up tasks are up to date!
              </div>
            </div>

            <button
              @click="store.currentView = 'queues'; store.activeQueueFilter = 'due_today'; isBellMenuOpen = false"
              class="w-full mt-2 py-1.5 text-center text-xs font-semibold text-red-400 hover:text-red-300 hover:underline border-t border-white/[0.08] pt-2"
            >
              View All Smart Queues →
            </button>
          </div>
        </div>

        <!-- Import / Export CSV -->
        <button
          @click="handleOpenImportExport"
          title="Import / Export Lead Data (CSV)"
          class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#13131A] hover:bg-[#1B1B24] text-zinc-200 border border-white/10 hover:border-red-500/40 transition-colors"
        >
          <FileSpreadsheet class="w-3.5 h-3.5 text-emerald-400" />
          <span class="hidden md:inline">CSV</span>
        </button>

        <!-- Desktop Add Lead Button -->
        <button
          @click="handleOpenNewLead"
          class="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white shadow-md shadow-red-600/35 active:scale-95 transition-all whitespace-nowrap flex-shrink-0"
        >
          <Plus class="w-4 h-4 stroke-[2.5]" />
          <span>Add Lead</span>
        </button>

        <!-- User Profile & Logout Dropdown -->
        <div ref="userContainerRef" class="relative">
          <button
            @click.stop="toggleUserMenu"
            class="flex items-center gap-1.5 p-1 sm:p-1.5 rounded-xl bg-[#13131A] hover:bg-[#1B1B24] border border-white/10 hover:border-red-500/40 transition-colors"
            title="User Profile & Settings"
          >
            <img
              :src="store.currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'"
              class="w-6 h-6 rounded-full object-cover border border-red-500/40"
            />
          </button>

          <!-- User Menu Dropdown -->
          <div
            v-if="isUserMenuOpen"
            class="absolute right-0 mt-2 w-64 bg-[#0E0E13] rounded-2xl shadow-2xl border border-white/10 py-3 px-3 z-50 animate-in fade-in slide-in-from-top-2 text-xs"
          >
            <div class="flex items-center gap-2.5 pb-2.5 border-b border-white/[0.08]">
              <img
                :src="store.currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'"
                class="w-8 h-8 rounded-full object-cover border border-red-500/40 flex-shrink-0"
              />
              <div class="min-w-0">
                <div class="font-bold text-white truncate">{{ store.currentUser?.name || store.currentSalesperson }}</div>
                <div class="text-[11px] text-zinc-400 truncate">{{ store.currentUser?.email || 'sales@nexleads.io' }}</div>
                <div class="text-[10px] text-red-400 font-semibold truncate">{{ store.currentUser?.role || 'Senior SDR' }}</div>
              </div>
            </div>

            <div class="py-2 space-y-1">
              <button
                @click="store.fetchAllFromDB(); isUserMenuOpen = false"
                class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/[0.06] text-zinc-300 transition-colors font-medium flex items-center justify-between"
              >
                <span>Refresh Database</span>
                <RotateCcw class="w-3.5 h-3.5 text-red-400" />
              </button>
            </div>

            <div class="pt-2 border-t border-white/[0.08]">
              <button
                @click="store.logoutUser(); isUserMenuOpen = false"
                class="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-red-400 hover:bg-red-950/60 font-bold transition-colors"
              >
                <LogOut class="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>
