import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#08090C',
        deep: '#0D0E12',
        surface: '#12151D',
        surfaceBorder: 'rgba(255, 255, 255, 0.08)',
        charcoal: '#181C26',
        basalt: '#08090C',
        amber: {
          DEFAULT: '#F59E0B',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
          900: '#451A03',
        },
        gold: {
          DEFAULT: '#FFB800',
          300: '#FFD566',
          400: '#FFC72C',
          500: '#FFB800',
        },
        lime: {
          DEFAULT: '#84CC16',
          300: '#BEF264',
          400: '#A3E635',
          500: '#84CC16',
          neon: '#CCFF00',
        },
        coral: '#FB7185',
        infrared: '#FF4D00',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['Space Grotesk', 'JetBrains Mono', 'monospace'],
        display: ['Space Grotesk', 'Inter', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 20s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
