/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          '"Segoe UI"',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
        mono: [
          '"SF Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      colors: {
        accent: {
          DEFAULT: 'rgb(var(--sd-accent-rgb) / <alpha-value>)',
        },
        canvas: {
          DEFAULT: 'rgb(var(--sd-canvas-rgb) / <alpha-value>)',
          subtle: 'rgb(var(--sd-canvas-subtle-rgb) / <alpha-value>)',
        },
      },
      borderRadius: {
        'glass-sm': '0.875rem',
        glass: '1.25rem',
        'glass-lg': '1.625rem',
        'glass-xl': '2rem',
      },
      boxShadow: {
        glass:
          '0 8px 30px -6px rgba(15, 23, 42, 0.10), inset 0 1px 0 0 var(--sd-specular-top), inset 0 0 0 1px var(--sd-glass-stroke)',
        'glass-dark':
          '0 12px 36px -8px rgba(0, 0, 0, 0.45), inset 0 1px 0 0 var(--sd-specular-top), inset 0 0 0 1px var(--sd-glass-stroke)',
        'glass-float':
          '0 20px 50px -12px rgba(15, 23, 42, 0.22), 0 4px 16px -2px rgba(15, 23, 42, 0.08), inset 0 1px 0 0 var(--sd-specular-top)',
        'icon-tile':
          '0 10px 24px -6px rgba(15, 23, 42, 0.18), inset 0 1px 1px rgba(255, 255, 255, 0.35)',
      },
      screens: {
        xs: '375px',
      },
    },
  },
  plugins: [],
};
