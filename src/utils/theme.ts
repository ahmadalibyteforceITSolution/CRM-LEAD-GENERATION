import { ref } from 'vue';

export type ThemeMode = 'dark' | 'light';

const STORAGE_KEY = 'nexleads_theme';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  return 'dark';
}

export const currentTheme = ref<ThemeMode>(getInitialTheme());

export function applyTheme(mode: ThemeMode) {
  currentTheme.value = mode;
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light-theme');
  } else {
    root.classList.remove('dark');
    root.classList.add('light-theme');
  }
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {}
}

export function toggleTheme() {
  applyTheme(currentTheme.value === 'dark' ? 'light' : 'dark');
}

export function initTheme() {
  applyTheme(getInitialTheme());
}
