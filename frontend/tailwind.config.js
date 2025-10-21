/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f1f5f9',
          100: '#e2e8f0',
          200: '#cbd5e1',
          300: '#94a3b8',
          400: '#64748b',
          500: '#475569',
          600: '#334155',
          700: '#1e293b',
          800: '#0f172a',
          900: '#0c1220',
          950: '#1a237e', // Main navy blue color from the design
        },
        orange: {
          500: '#ff6f00', // Main orange color from the design
          600: '#e65100',
        }
      },
      spacing: {
        '15': '3.75rem',
        '18': '4.5rem',
        '30': '7.5rem',
      },
      borderWidth: {
        '3': '3px',
      }
    },
  },
  plugins: [
    require('@tailwindcss/line-clamp'),
  ],
}
