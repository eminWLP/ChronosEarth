/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          'sans-serif',
        ],
        mono: [
          '"SF Mono"',
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
      transitionTimingFunction: {
        'apple-spring': 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      letterSpacing: {
        'apple-tight': '-0.025em',
        'apple-display': '-0.035em',
      },
      boxShadow: {
        'liquid-glass': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.3), 0 12px 36px 0 rgba(0, 0, 0, 0.45)',
        'liquid-toolbar': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.32), 0 8px 32px 0 rgba(0, 0, 0, 0.5)',
        'apple-card': '0 4px 20px -2px rgba(0, 0, 0, 0.35)',
      },
      colors: {
        apple: {
          dark: '#1c1c1e',
          matte: '#141416',
          card: '#222226',
          surface: '#2c2c2e',
          border: 'rgba(255, 255, 255, 0.25)',
          borderSubtle: 'rgba(255, 255, 255, 0.12)',
          blue: '#0a84ff',
          cyan: '#64d2ff',
          green: '#30d158',
          orange: '#ff9f0a',
          red: '#ff453a',
          indigo: '#5e5ce6',
        },
        command: {
          bg: '#000000',
          panel: 'rgba(28, 28, 30, 0.72)',
          border: 'rgba(255, 255, 255, 0.25)',
        },
      },
    },
  },
  plugins: [],
};
