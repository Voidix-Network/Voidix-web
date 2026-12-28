/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{astro,html,js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
        gray: {
          50: '#fafafa',
          100: '#ededed',
          200: '#e0e0e0',
          300: '#c9c9c9',
          400: '#a1a1a1',
          500: '#909090',
          600: '#484848',
          700: '#2e2e2e',
          800: '#141414',
          900: '#000000',
        },
        indigo: { 400: '#818cf8', 500: '#6366f1', 600: '#4f46e5' },
      },
      fontFamily: {
        sans: ['Geist Variable', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', 'system-ui', 'sans-serif'],
        mono: [
          'Geist Mono Variable',
          'PingFang SC',
          'Microsoft YaHei',
          'Noto Sans SC',
          'ui-monospace',
          'SFMono-Regular',
          'Monaco',
          'Consolas',
          'Liberation Mono',
          'Courier New',
          'monospace',
        ],
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'gradient-flow': 'gradient-flow 3s ease-in-out infinite',
      },
      keyframes: {
        float: { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        'gradient-flow': {
          '0%': { 'background-position': '0% 50%' },
          '50%': { 'background-position': '100% 50%' },
          '100%': { 'background-position': '0% 50%' },
        },
      },
      perspective: { 1000: '1000px' },
      boxShadow: { hover: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)' },
      transitionDuration: { 300: '300ms' },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};
