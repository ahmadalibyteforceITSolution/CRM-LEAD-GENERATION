<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useCRMStore } from '@/stores/crmStore';
import {
  FileSpreadsheet,
  Download,
  Upload,
  X,
  FileCheck,
  CheckCircle2,
  AlertCircle,
  UserCheck
} from 'lucide-vue-next';

const store = useCRMStore();

const fileInput = ref<HTMLInputElement | null>(null);
const parsedLeadsCount = ref<number | null>(null);
const parsedData = ref<any[]>([]);
const errorMessage = ref<string>('');
const duplicateErrors = ref<string[]>([]);
const successMessage = ref<string>('');

const isImporting = ref<boolean>(false);

const assignableSalespersons = computed(() => {
  return store.salespersons.filter(sp => sp.role !== 'SuperAdmin' && sp.name.toLowerCase() !== 'superadmin');
});

const selectedImportAssignee = ref<string>('');

watch(() => store.isImportExportModalOpen, (isOpen) => {
  if (isOpen) {
    if (store.currentUser?.role === 'SuperAdmin' || store.currentUser?.role === 'Admin') {
      selectedImportAssignee.value = assignableSalespersons.value[0]?.name || 'Laiba Khan';
    } else {
      selectedImportAssignee.value = store.currentUser?.name || store.currentSalesperson || 'Laiba Khan';
    }
  }
}, { immediate: true });

function handleExport() {
  store.exportLeadsToCSV();
}

function parseCSV(text: string): string[][] {
  const cleanText = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentVal = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        currentVal += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      currentRow.push(currentVal.trim());
      currentVal = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && next === '\n') i++;
      currentRow.push(currentVal.trim());
      if (currentRow.some(cell => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentVal = '';
    } else {
      currentVal += ch;
    }
  }
  if (currentVal.length > 0 || currentRow.length > 0) {
    currentRow.push(currentVal.trim());
    if (currentRow.some(cell => cell.length > 0)) {
      rows.push(currentRow);
    }
  }
  return rows;
}

function handleFileChange(event: Event) {
  errorMessage.value = '';
  successMessage.value = '';
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const text = e.target?.result as string;
      const matrix = parseCSV(text);
      if (matrix.length < 2) {
        errorMessage.value = 'CSV file must have a header row and at least one lead row.';
        return;
      }

      const headers = matrix[0];
      const rows: any[] = [];

      for (let i = 1; i < matrix.length; i++) {
        const values = matrix[i];
        const rowObj: any = {};
        headers.forEach((h, index) => {
          rowObj[h.trim()] = values[index] ? values[index].trim() : '';
        });
        rows.push(rowObj);
      }

      parsedData.value = rows;
      parsedLeadsCount.value = rows.length;
    } catch (err: any) {
      errorMessage.value = 'Failed to parse CSV file: ' + (err.message || 'Invalid format');
    }
  };
  reader.readAsText(file);
}

async function confirmImport() {
  if (parsedData.value.length === 0 || isImporting.value) return;
  errorMessage.value = '';
  duplicateErrors.value = [];
  successMessage.value = '';
  isImporting.value = true;
  try {
    const targetRep = (store.currentUser?.role === 'SuperAdmin' || store.currentUser?.role === 'Admin')
      ? selectedImportAssignee.value
      : (store.currentUser?.name || store.currentSalesperson || 'Laiba Khan');
    const result = await store.importLeadsFromCSV(parsedData.value, targetRep);
    if (result.imported > 0) {
      const assignedNote = targetRep && targetRep !== '__csv__' ? ` and assigned to ${targetRep}` : '';
      successMessage.value = `Successfully imported ${result.imported} lead(s)${assignedNote}!`;
    }
    const allErrors = [...result.duplicates, ...result.errors];
    if (allErrors.length > 0) {
      duplicateErrors.value = allErrors;
      errorMessage.value = result.duplicates.length > 0
        ? `Duplicate Lead Error: ${result.duplicates.length} lead(s) already exist in the CRM and were rejected.`
        : `${result.errors.length} lead(s) could not be imported.`;
    }
    parsedData.value = [];
    parsedLeadsCount.value = null;
    if (fileInput.value) fileInput.value.value = '';
  } catch (err: any) {
    errorMessage.value = err?.message || 'Import encountered an error.';
  } finally {
    isImporting.value = false;
  }
}

function downloadSampleCSV() {
  const headers = [
    'Lead Name',
    'Company Name',
    'Phone Number',
    'WhatsApp Number',
    'Email',
    'City',
    'Full Address',
    'Industry',
    'Service Required',
    'Lead Source',
    'Priority',
    'Pipeline Stage',
    'Project Type',
    'Project Location',
    'Budget Range',
    'Area Size',
    'Timeline',
    'Assigned Salesperson',
    'Next Action',
    'Notes'
  ];

  const sampleRows = [
    [
      '"Marcus Sterling"',
      '"Sterling Logistics"',
      '"+1 555-492-8819"',
      '"+1 555-492-8819"',
      '"marcus@sterlinglogistics.com"',
      '"Dallas, TX"',
      '"400 Main St, Dallas, TX"',
      '"Logistics"',
      '"Fleet Management CRM"',
      '"Google Maps"',
      '"Hot"',
      '"Interested"',
      '"Commercial"',
      '"Downtown Dallas"',
      '"1m-2m"',
      '"1000-2000 sq.ft"',
      '"Immediately"',
      '"Laiba Khan"',
      '"First cold call to CEO"',
      '"Looking for turnkey lead generation system and WhatsApp follow-up automation."'
    ],
    [
      '"Sophia Lin"',
      '"Nova Cloud Dynamics"',
      '"+1 555-831-2244"',
      '"+1 555-831-2244"',
      '"sophia@novacloud.io"',
      '"Seattle, WA"',
      '"Floor 12, Westlake Ave, Seattle, WA"',
      '"SaaS & Tech"',
      '"B2B Outbound Campaigns"',
      '"LinkedIn"',
      '"Warm"',
      '"Contacted"',
      '"Office"',
      '"Seattle Tech Hub"',
      '"2m-3m"',
      '"2000-3000 sq.ft"',
      '"0-1 month"',
      '"Laiba Khan"',
      '"Send WhatsApp credentials & case study"',
      '"High budget client from LinkedIn campaign. Ready for demo next week."'
    ]
  ];

  const sampleCSV = '\uFEFF' + [headers.join(','), ...sampleRows.map(r => r.join(','))].join('\n');

  const blob = new Blob([sampleCSV], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sample_leads_template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
</script>

<template>
  <div
    v-if="store.isImportExportModalOpen"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
  >
    <div class="bg-[#0D0D12] border border-red-900/40 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
      <!-- Header -->
      <div class="theme-dark-surface px-6 py-4 border-b border-red-900/40 bg-gradient-to-r from-[#3D060E] via-[#6B0B18] to-[#120406] text-white flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
            <FileSpreadsheet class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold">CSV Lead Data Hub</h3>
            <p class="text-xs text-slate-400">Bulk import scraped leads (Google Maps / LinkedIn) or export CRM records</p>
          </div>
        </div>

        <button
          @click="store.isImportExportModalOpen = false"
          class="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Content -->
      <div class="p-6 space-y-6 text-xs overflow-y-auto">
        <!-- Section: Export -->
        <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
          <div class="flex items-center justify-between">
            <div>
              <h4 class="font-bold text-slate-900 dark:text-white text-xs">Export All Leads</h4>
              <p class="text-[11px] text-slate-500">Download complete lead database with call logs and follow-up history as a CSV file</p>
            </div>

            <button
              @click="handleExport"
              class="theme-dark-surface px-4 py-2 rounded-xl font-bold bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white flex items-center gap-2 shadow-md shadow-red-700/30 active:scale-95 transition-all flex-shrink-0"
            >
              <Download class="w-4 h-4" />
              <span>Export CSV ({{ store.leads.length }})</span>
            </button>
          </div>
        </div>

        <!-- Section: Import -->
        <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <h4 class="font-bold text-slate-900 dark:text-white text-xs">Bulk Import Leads</h4>
              <p class="text-[11px] text-slate-500">Upload CSV file with columns like Lead Name, Company, Phone, Industry, etc.</p>
            </div>

            <button
              @click="downloadSampleCSV"
              class="text-[11px] text-red-400 hover:text-red-300 font-bold hover:underline"
            >
              Download Sample CSV
            </button>
          </div>

          <!-- Target Sales Manager / Rep Assignment Selector -->
          <div class="p-3 rounded-xl bg-[#13131A] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <UserCheck class="w-4 h-4 text-red-400 flex-shrink-0" />
              <div>
                <div class="font-bold text-white text-xs">Send / Assign Imported Leads To</div>
                <div class="text-[10px] text-zinc-400">Select which Sales Manager or Salesperson will receive these leads</div>
              </div>
            </div>
            <select
              v-if="store.currentUser?.role === 'SuperAdmin' || store.currentUser?.role === 'Admin'"
              v-model="selectedImportAssignee"
              class="bg-[#0D0D12] border border-red-500/40 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-red-600/35 cursor-pointer w-full sm:w-auto sm:min-w-[240px]"
            >
              <option v-for="sp in assignableSalespersons" :key="sp.id" :value="sp.name">
                {{ sp.name }} ({{ sp.role }})
              </option>
              <option value="__csv__">Use CSV "Assigned Salesperson" Column</option>
            </select>
            <span v-else class="px-3 py-1.5 rounded-xl bg-[#0D0D12] border border-white/10 text-xs font-bold text-zinc-200">
              {{ selectedImportAssignee }}
            </span>
          </div>

          <div class="border-2 border-dashed border-white/15 rounded-xl p-6 text-center hover:border-red-500/60 transition-colors bg-[#13131A]">
            <Upload class="w-8 h-8 mx-auto text-red-400 mb-2" />
            <label class="font-bold text-red-400 hover:text-red-300 hover:underline cursor-pointer">
              <span>Choose CSV file</span>
              <input
                ref="fileInput"
                type="file"
                accept=".csv,text/csv"
                @change="handleFileChange"
                class="hidden"
              />
            </label>
            <p class="text-[11px] text-zinc-400 mt-1">Supports your Google Sheet / ShortLeadsTable CSV & CRM Export CSV</p>
          </div>

          <!-- Parsed count banner -->
          <div v-if="parsedLeadsCount !== null" class="p-3 rounded-xl bg-red-950/50 border border-red-700/60 flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <FileCheck class="w-4 h-4 text-red-400 flex-shrink-0" />
              <span class="font-bold text-red-100">
                {{ parsedLeadsCount }} leads ready → Assign to:
                <span class="underline text-white">{{ selectedImportAssignee === '__csv__' ? 'CSV Column' : selectedImportAssignee }}</span>
              </span>
            </div>

            <button
              @click="confirmImport"
              :disabled="isImporting"
              class="px-4 py-1.5 rounded-xl font-bold bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 disabled:opacity-50 text-white shadow-md shadow-red-700/25"
            >
              {{ isImporting ? 'Importing...' : 'Import Now' }}
            </button>
          </div>

          <!-- Alert Messages -->
          <div v-if="successMessage" class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 text-emerald-800 dark:text-emerald-200 flex items-center gap-2 font-semibold">
            <CheckCircle2 class="w-4 h-4 text-emerald-600" />
            <span>{{ successMessage }}</span>
          </div>

          <div v-if="errorMessage" class="p-3.5 rounded-xl bg-red-950/60 border border-red-600/70 text-red-200 space-y-2">
            <div class="flex items-center gap-2 font-bold">
              <AlertCircle class="w-4 h-4 text-red-400 flex-shrink-0" />
              <span>{{ errorMessage }}</span>
            </div>
            <ul v-if="duplicateErrors.length > 0" class="max-h-40 overflow-y-auto space-y-1 pl-6 list-disc text-[11px] text-red-300 font-medium">
              <li v-for="(item, idx) in duplicateErrors" :key="idx">{{ item }}</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
