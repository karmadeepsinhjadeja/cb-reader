import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#111111',
        panel: '#1c1c1c',
        card: '#222222',
        cream: '#f5f0e8',
        muted: '#a5a5a5',
        gold: '#c89b5c',
        line: '#2d2d2d',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Iowan Old Style', 'Palatino Linotype', 'Book Antiqua', 'Georgia', 'serif'],
      },
      boxShadow: {
        cover: '0 18px 45px rgba(0,0,0,.35)',
        glow: '0 0 0 1px rgba(200,155,92,.18), 0 12px 40px rgba(0,0,0,.28)',
      },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: { 'fade-up': 'fade-up .5s ease-out both' },
    },
  },
  plugins: [],
};
export default config;
