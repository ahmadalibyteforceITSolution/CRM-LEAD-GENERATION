/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: {
          50: '#f5f5f7',
          100: '#e4e4e9',
          200: '#c8c8d2',
          300: '#9e9eae',
          400: '#717182',
          500: '#525260',
          600: '#3a3a45',
          700: '#272730',
          800: '#18181f',
          850: '#121218',
          900: '#0d0d11',
          950: '#060608',
        },
        crimson: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
          950: '#450a0a',
        },
        brand: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
          950: '#450a0a',
        },
        primary: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
          950: '#450a0a',
        },
        whatsapp: {
          500: '#25D366',
          600: '#128C7E',
          700: '#075E54',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'glow': '0 0 28px -5px rgba(220, 38, 38, 0.35)',
        'glow-red': '0 0 32px -6px rgba(220, 38, 38, 0.45)',
        'glow-green': '0 0 25px -5px rgba(37, 211, 102, 0.25)',
        'card': '0 1px 3px 0 rgba(0, 0, 0, 0.45), 0 1px 2px 0 rgba(0, 0, 0, 0.3)',
        'card-hover': '0 12px 28px -6px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(220, 38, 38, 0.25)',
      }
    },
  },
  plugins: [],
}
