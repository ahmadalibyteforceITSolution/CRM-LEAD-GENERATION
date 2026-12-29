<script setup lang="ts">
import { ref } from 'vue';
import { useCRMStore } from '@/stores/crmStore';
import {
  Sparkles,
  PhoneCall,
  MessageCircle,
  ShieldCheck,
  Lock,
  Mail,
  User,
  Building,
  Briefcase,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Sun,
  Moon
} from 'lucide-vue-next';
import { currentTheme, toggleTheme } from '@/utils/theme';

const store = useCRMStore();

// 'login' | 'signup'
const authMode = ref<'login' | 'signup'>('login');

// Form state
const loginEmail = ref('');
const loginPassword = ref('');
const rememberMe = ref(true);
const showPassword = ref(false);

function handleForgotPassword() {
  window.alert('Please contact your CRM administrator to reset your password.');
}

// Sign up state
const signupName = ref('');
const signupCompanyName = ref('');
const signupEmail = ref('');
const signupRole = ref('Senior SDR / Closer');
const signupPassword = ref('');
const signupConfirmPassword = ref('');
const showSignupPassword = ref(false);
const termsAccepted = ref(true);

const localError = ref('');
const isSubmitting = ref(false);

async function handleLogin() {
  localError.value = '';
  if (!loginEmail.value.trim() || !loginPassword.value) {
    localError.value = 'Please enter both email and password';
    return;
  }

  isSubmitting.value = true;
  const success = await store.loginUser(loginEmail.value.trim(), loginPassword.value);
  isSubmitting.value = false;
  if (!success) {
    localError.value = store.authError || 'Invalid email or password';
  }
}

async function handleSignup() {
  localError.value = '';
  if (!signupName.value.trim()) {
    localError.value = 'Please enter your full name';
    return;
  }
  if (!signupEmail.value.trim() || !signupEmail.value.includes('@')) {
    localError.value = 'Please enter a valid work email address';
    return;
  }
  if (signupPassword.value.length < 6) {
    localError.value = 'Password must be at least 6 characters long';
    return;
  }
  if (signupPassword.value !== signupConfirmPassword.value) {
    localError.value = 'Passwords do not match';
    return;
  }

  isSubmitting.value = true;
  const success = await store.registerUser({
    name: signupName.value.trim(),
    email: signupEmail.value.trim(),
    password: signupPassword.value,
    role: signupRole.value,
    companyName: signupCompanyName.value.trim() || 'NexLeads Agency'
  });
  isSubmitting.value = false;
  if (!success) {
    localError.value = store.authError || 'Failed to create account. Please try again.';
  }
}
</script>

<template>
  <div class="min-h-screen w-full bg-[#070406] text-zinc-100 overflow-y-auto overflow-x-hidden selection:bg-red-600 selection:text-white py-6 sm:py-10 px-3 sm:px-6 flex flex-col justify-start sm:justify-center items-center relative">
    <!-- Ambient glowing black & crimson backgrounds -->
    <div class="fixed inset-0 overflow-hidden pointer-events-none z-0">
      <div class="absolute -top-44 -left-44 w-[520px] h-[520px] bg-red-900/25 rounded-full blur-[130px]"></div>
      <div class="absolute -bottom-44 -right-32 w-[580px] h-[580px] bg-red-700/25 rounded-full blur-[140px]"></div>
      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[680px] bg-red-950/20 rounded-full blur-[150px]"></div>
    </div>

    <!-- Main Split Card Container -->
    <div class="relative z-10 w-full max-w-md lg:max-w-5xl bg-[#0C0C10]/95 border border-red-900/35 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-[0_25px_80px_-15px_rgba(0,0,0,0.9)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 my-auto">

      <!-- LEFT BRAND HERO (Desktop only — hidden on mobile so only login form shows) -->
      <div class="theme-dark-surface hidden lg:flex lg:col-span-5 p-6 sm:p-8 lg:p-10 bg-gradient-to-br from-[#3D060E] via-[#7A0D1C] to-[#1A0407] border-r border-red-900/40 flex-col justify-between relative overflow-hidden">
        <div class="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:18px_18px] opacity-15"></div>
        <div class="absolute -bottom-24 -right-24 w-64 h-64 bg-red-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div class="relative z-10 space-y-5 sm:space-y-6">
          <!-- Brand Wordmark + Accent Bar -->
          <div class="space-y-3">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-black/40 border border-white/15 backdrop-blur-md flex items-center justify-center text-red-400 shadow-lg flex-shrink-0">
                <Sparkles class="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-black text-xl sm:text-2xl text-white tracking-tight uppercase">NEX<span class="text-red-400">LEADS</span></span>
                  <span class="text-[9px] uppercase font-mono font-bold px-2 py-0.5 rounded-full bg-black/40 text-red-200 border border-white/15">CRM PRO</span>
                </div>
                <p class="text-[11px] sm:text-xs text-red-100/75 font-medium">Complete Lead Management & Sales Hub</p>
              </div>
            </div>
            <!-- Fading accent bar -->
            <div class="h-0.5 w-28 rounded-full bg-gradient-to-r from-red-400 via-red-500/70 to-transparent"></div>
          </div>

          <!-- Headline & Pitch -->
          <div class="space-y-1.5 sm:space-y-2">
            <h1 class="text-lg sm:text-xl lg:text-2xl font-black text-white leading-tight tracking-tight">
              High-Velocity Sales & Follow-Up Machine
            </h1>
            <p class="text-xs text-red-100/80 leading-relaxed hidden sm:block">
              Automate cold calling logs, instant WhatsApp touchpoints, and maintain 100% 5-Golden-Rule compliance for your sales reps.
            </p>
          </div>

          <!-- Glassmorphic Feature Pills -->
          <div class="space-y-2.5 hidden sm:block">
            <div class="text-[10px] font-bold uppercase tracking-[0.16em] text-red-200/70">
              Everything You Need In One Place
            </div>
            <div class="flex flex-wrap gap-1.5">
              <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-white backdrop-blur-sm">Cold Calling</span>
              <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-white backdrop-blur-sm">WhatsApp Hub</span>
              <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-white backdrop-blur-sm">11-Stage Pipeline</span>
              <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-white backdrop-blur-sm">Smart Queues</span>
              <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-white backdrop-blur-sm">5 Golden Rules</span>
              <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-white/85 backdrop-blur-sm">ROI Analytics</span>
            </div>
          </div>

          <!-- Feature Highlights Checklist -->
          <div class="space-y-2 pt-1 hidden md:block">
            <div class="flex items-center gap-3 p-2.5 rounded-xl bg-black/30 border border-white/10 backdrop-blur-sm">
              <div class="w-8 h-8 rounded-lg bg-red-500/20 text-red-300 border border-red-400/20 flex items-center justify-center flex-shrink-0">
                <PhoneCall class="w-4 h-4" />
              </div>
              <div class="text-xs">
                <strong class="text-white font-bold block">Interactive Cold Call Logger</strong>
                <span class="text-red-100/70 text-[11px]">Live stopwatch, dispositions & instant notes</span>
              </div>
            </div>

            <div class="flex items-center gap-3 p-2.5 rounded-xl bg-black/30 border border-white/10 backdrop-blur-sm">
              <div class="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/20 flex items-center justify-center flex-shrink-0">
                <MessageCircle class="w-4 h-4" />
              </div>
              <div class="text-xs">
                <strong class="text-white font-bold block">1-Click WhatsApp Hub</strong>
                <span class="text-red-100/70 text-[11px]">Personalized templates & direct wa.me launch</span>
              </div>
            </div>

            <div class="flex items-center gap-3 p-2.5 rounded-xl bg-black/30 border border-white/10 backdrop-blur-sm">
              <div class="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/20 flex items-center justify-center flex-shrink-0">
                <ShieldCheck class="w-4 h-4" />
              </div>
              <div class="text-xs">
                <strong class="text-white font-bold block">5 Golden Rules Compliance</strong>
                <span class="text-red-100/70 text-[11px]">Zero dropped leads & automated smart queues</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Bottom 3-Column Metrics Bar + Status -->
        <div class="relative z-10 pt-4 lg:pt-6 border-t border-white/15 mt-4 lg:mt-6 space-y-3">
          <div class="grid grid-cols-3 divide-x divide-white/15 text-center">
            <div class="px-1">
              <div class="text-sm font-black text-white">11</div>
              <div class="text-[9px] uppercase tracking-wider text-red-100/70 font-semibold">Stages</div>
            </div>
            <div class="px-1">
              <div class="text-sm font-black text-white">99.9%</div>
              <div class="text-[9px] uppercase tracking-wider text-red-100/70 font-semibold">Uptime</div>
            </div>
            <div class="px-1">
              <div class="text-sm font-black text-white">24/7</div>
              <div class="text-[9px] uppercase tracking-wider text-red-100/70 font-semibold">DB Sync</div>
            </div>
          </div>
          <div class="flex items-center justify-between text-[11px] text-red-100/75 pt-1">
            <div class="flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>MongoDB Atlas Active</span>
            </div>
            <span class="font-bold text-white/90">v2.5 CRM</span>
          </div>
        </div>
      </div>

      <!-- RIGHT AUTH FORM PANEL (Deep Obsidian Black) -->
      <div class="lg:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-between bg-[#0B0B0F] space-y-6">
        <div>
          <!-- Mobile-only compact brand header -->
          <div class="flex lg:hidden items-center gap-2.5 mb-5">
            <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-red-700 to-red-500 flex items-center justify-center text-white shadow-md shadow-red-600/35 flex-shrink-0">
              <Sparkles class="w-4 h-4" />
            </div>
            <div class="flex items-center gap-1.5">
              <span class="font-black text-lg text-white tracking-tight uppercase">NEX<span class="text-red-500">LEADS</span></span>
              <span class="text-[9px] uppercase font-mono font-bold px-1.5 py-0.5 rounded bg-red-600/20 text-red-400 border border-red-500/30">CRM PRO</span>
            </div>
          </div>

          <!-- Top Auth Header + Theme Toggle (Sign In Only — SuperAdmin creates profiles internally) -->
          <div class="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.08] pb-4 mb-6">
            <div>
              <h2 class="text-lg font-extrabold text-white tracking-tight">
                Welcome Back
              </h2>
              <p class="text-[11px] text-zinc-400 mt-0.5">
                Sign in with your assigned CRM credentials
              </p>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="toggleTheme()"
                :title="currentTheme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'"
                class="p-2 rounded-xl bg-[#14141A] border border-white/[0.08] text-zinc-300 hover:border-red-500/40 transition-colors"
              >
                <Sun v-if="currentTheme === 'dark'" class="w-4 h-4 text-amber-400" />
                <Moon v-else class="w-4 h-4 text-red-600" />
              </button>
            </div>
          </div>

          <!-- Error Alert Banner -->
          <div
            v-if="localError"
            class="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-700/70 text-red-200 text-xs flex items-center gap-2 animate-in fade-in"
          >
            <AlertCircle class="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{{ localError }}</span>
          </div>

          <!-- ==================== SIGN IN FORM ==================== -->
          <form v-if="authMode === 'login'" @submit.prevent="handleLogin" class="space-y-4">
            <div>
              <label class="block text-xs font-bold text-zinc-300 mb-1.5">Work Email Address</label>
              <div class="relative">
                <Mail class="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  v-model="loginEmail"
                  type="email"
                  placeholder="name@company.com"
                  required
                  class="w-full bg-[#13131A] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600/40 focus:border-red-500 transition-all font-medium"
                />
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="text-xs font-bold text-zinc-300">Password</label>
                <a href="#" @click.prevent="handleForgotPassword()" class="text-[11px] text-red-400 hover:text-red-300 hover:underline font-semibold">
                  Forgot password?
                </a>
              </div>
              <div class="relative">
                <Lock class="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  v-model="loginPassword"
                  :type="showPassword ? 'text' : 'password'"
                  placeholder="••••••••••••"
                  required
                  class="w-full bg-[#13131A] border border-white/10 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600/40 focus:border-red-500 transition-all font-medium"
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

            <div class="flex items-center justify-between text-xs pt-0.5">
              <label class="flex items-center gap-2 cursor-pointer text-zinc-400 hover:text-zinc-200">
                <input type="checkbox" v-model="rememberMe" class="rounded bg-[#13131A] border-white/15 accent-red-600 text-red-600 focus:ring-red-500" />
                <span>Remember me for 30 days</span>
              </label>
            </div>

            <!-- Submit Button -->
            <button
              type="submit"
              :disabled="isSubmitting"
              class="w-full py-3 rounded-xl bg-gradient-to-r from-red-700 via-red-600 to-red-700 hover:from-red-600 hover:to-red-600 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-700/35 transition-all active:scale-[0.99] mt-2"
            >
              <span>{{ isSubmitting ? 'Authenticating...' : 'Sign In to Workspace' }}</span>
              <ArrowRight class="w-4 h-4" />
            </button>

            <p class="text-[11px] text-zinc-500 text-center pt-2">
              Need an account? Only <strong class="text-zinc-300">SuperAdmin</strong> can create new salesperson profiles after signing in.
            </p>
          </form>
        </div>

        <!-- Footer terms -->
        <div class="pt-4 border-t border-white/[0.06] text-center text-[11px] text-zinc-500">
          <span>Protected by Enterprise Encryption • <strong class="text-zinc-300">NexLeads</strong> Multi-Tenant CRM</span>
        </div>
      </div>
    </div>
  </div>
</template>
