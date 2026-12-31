/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#EC4899',
          50: '#FDF2F8',
          100: '#FCE7F3',
          200: '#FBCFE8',
          700: '#BE185D',
          800: '#9D174D',
          900: '#831843',
        },
        emerald: {
          50: '#FDF2F8',
          100: '#FCE7F3',
          200: '#FBCFE8',
          300: '#F9A8D4',
          400: '#F472B6',
          500: '#EC4899',
          600: '#DB2777',
          700: '#BE185D',
          800: '#9D174D',
          900: '#831843',
          950: '#500724',
          brand: '#EC4899',
          dark: '#DB2777',
        },
        mint: '#FCE7F3',
        canvas: '#FFF7FB',
        ink: '#3F1D2C',
        muted: '#A66F85',
        warning: '#F59E0B',
        danger: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(190, 24, 93, 0.04), 0 1px 3px 0 rgba(190, 24, 93, 0.07)',
        cardHover: '0 8px 24px -4px rgba(219, 39, 119, 0.12), 0 2px 6px -2px rgba(219, 39, 119, 0.06)',
        soft: '0 4px 16px -2px rgba(219, 39, 119, 0.12)',
      },
      borderRadius: {
        card: '16px',
      },
    },
  },
  plugins: [],
};
