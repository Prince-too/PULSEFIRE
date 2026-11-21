import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/game/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        arcade: {
          darkest: '#040711',
          darker: '#090e1c',
          dark: '#0f172a',
          surface: '#1e293b',
          border: '#334155',
          cyan: '#00f0ff',
          pink: '#f43f5e',
          amber: '#f59e0b',
          emerald: '#10b981',
          purple: '#8b5cf6',
          text: '#f8fafc',
          muted: '#94a3b8',
        },
      },
      fontFamily: {
        display: ['var(--font-rajdhani)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-orbitron)', 'monospace'],
      },
      boxShadow: {
        'glow-cyan': '0 0 25px -3px rgba(0, 240, 255, 0.45)',
        'glow-pink': '0 0 25px -3px rgba(244, 63, 94, 0.45)',
        'glow-amber': '0 0 25px -3px rgba(245, 158, 11, 0.45)',
        'glow-emerald': '0 0 25px -3px rgba(16, 185, 129, 0.45)',
      },
      animation: {
        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'laser-sweep': 'sweep 2s ease-in-out infinite',
      },
      keyframes: {
        sweep: {
          '0%, 100%': { transform: 'translateX(-100%)' },
          '50%': { transform: 'translateX(100%)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
