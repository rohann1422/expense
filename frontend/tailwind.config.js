/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#14213D',
          50: '#EEF2F7',
          100: '#D6DFEC',
          200: '#AEBFCF',
          700: '#1D2F55',
          800: '#14213D',
          900: '#0E172B',
        },
        emerald: {
          brand: '#10B981',
          dark: '#059669',
        },
        mint: '#DDF7EB',
        canvas: '#F7F9FC',
        ink: '#202938',
        muted: '#8792A2',
        warning: '#F59E0B',
        danger: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(16, 24, 40, 0.04), 0 1px 3px 0 rgba(16, 24, 40, 0.06)',
        cardHover: '0 8px 24px -4px rgba(20, 33, 61, 0.08), 0 2px 6px -2px rgba(20, 33, 61, 0.04)',
        soft: '0 4px 16px -2px rgba(16, 24, 40, 0.08)',
      },
      borderRadius: {
        card: '16px',
      },
    },
  },
  plugins: [],
};
