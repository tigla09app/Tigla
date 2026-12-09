import type { Config } from 'tailwindcss';

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: v('canvas'),
        surface: v('surface'),
        surface2: v('surface-2'),
        ink: v('ink'),
        muted: v('muted'),
        line: v('line'),
        gold: { DEFAULT: v('gold'), bright: v('gold-bright'), deep: v('gold-deep') },
        indigo: { DEFAULT: v('indigo'), soft: v('indigo-soft') },
        night: { DEFAULT: '#121838', 2: '#1A2250', 3: '#252E6A' },
        success: v('success'),
        warn: v('warn'),
        danger: v('danger'),
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgb(var(--shadow) / .05), 0 10px 30px -12px rgb(var(--shadow) / .18)',
        glow: '0 8px 28px -8px rgb(var(--gold) / .55)',
      },
      keyframes: {
        barre: { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(320%)' } },
        rise: { from: { opacity: '0', transform: 'translateY(10px)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: { barre: 'barre 1.1s ease-in-out infinite', rise: 'rise .6s cubic-bezier(.2,.7,.2,1) both' },
    },
  },
  plugins: [],
};
export default config;
