import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cafe: {
          bg: 'rgb(var(--rgb-bg) / <alpha-value>)',
          surface: 'rgb(var(--rgb-surface) / <alpha-value>)',
          elevated: 'rgb(var(--rgb-elevated) / <alpha-value>)',
          border: 'rgb(var(--rgb-border) / <alpha-value>)',
          ink: 'rgb(var(--rgb-ink) / <alpha-value>)',
          muted: 'rgb(var(--rgb-muted) / <alpha-value>)',
          accent: 'rgb(var(--rgb-accent) / <alpha-value>)',
          'accent-hover': 'rgb(var(--rgb-accent-hover) / <alpha-value>)',
          wood: 'rgb(var(--rgb-wood) / <alpha-value>)',
          'wood-dark': 'rgb(var(--rgb-wood-dark) / <alpha-value>)',
          'wood-rim': 'rgb(var(--rgb-wood-rim) / <alpha-value>)',
          sage: 'rgb(var(--rgb-sage) / <alpha-value>)',
          amber: 'rgb(var(--rgb-amber) / <alpha-value>)',
          danger: 'rgb(var(--rgb-danger) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['var(--font-be-vietnam)', 'system-ui', 'sans-serif'],
        display: ['var(--font-fraunces)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'monospace'],
      },
      boxShadow: {
        card: '0 6px 20px -6px rgba(44, 30, 22, 0.10), 0 2px 6px -2px rgba(44, 30, 22, 0.06)',
        tactile: '0 3px 0 0 rgba(44, 30, 22, 0.85)',
        'tactile-sm': '0 2px 0 0 rgba(44, 30, 22, 0.85)',
        table: '0 18px 40px -12px rgba(61, 37, 18, 0.32), inset 0 2px 6px rgba(255, 245, 230, 0.25)',
      },
    },
  },
  plugins: [],
};

export default config;
