/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: '#0d0d0d',
          panel: '#1a1a19',
          border: '#2c2c2a',
          text: '#f0efec',
          textMuted: '#898781',
          accent: '#3987e5',
          accentHover: '#2a78d6',
          green: '#0ca30c',
          red: '#d03b3b',
          yellow: '#fab219',
          orange: '#d95926',
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}