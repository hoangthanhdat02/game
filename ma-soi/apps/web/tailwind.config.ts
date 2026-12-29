import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        wolf: {
          bg: 'rgb(var(--rgb-bg) / <alpha-value>)',
          surface: 'rgb(var(--rgb-surface) / <alpha-value>)',
          card: 'rgb(var(--rgb-card) / <alpha-value>)',
          border: 'rgb(var(--rgb-border) / <alpha-value>)',
          ink: 'rgb(var(--rgb-ink) / <alpha-value>)',
          muted: 'rgb(var(--rgb-muted) / <alpha-value>)',
          moon: 'rgb(var(--rgb-moon) / <alpha-value>)',
          blood: 'rgb(var(--rgb-blood) / <alpha-value>)',
          sage: 'rgb(var(--rgb-sage) / <alpha-value>)',
          violet: 'rgb(var(--rgb-violet) / <alpha-value>)',
          rose: 'rgb(var(--rgb-rose) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        mono: ['"Cascadia Mono"', '"Consolas"', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
