/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0F2137',
          50:  '#E7ECF1',
          100: '#C3CCD7',
          200: '#8E9DAE',
          300: '#5A6E84',
          400: '#2E455F',
          500: '#0F2137',
          600: '#0B1A2C',
          700: '#081421',
          800: '#050D16',
          900: '#02060B',
        },
        kwred: {
          DEFAULT: '#CC0000',
          50:  '#FBE5E5',
          100: '#F5BFBF',
          400: '#E33333',
          500: '#CC0000',
          600: '#A60000',
          700: '#800000',
        },
        income: '#16A34A',
        cost: '#EA580C',
        muted: '#6B7280',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"DM Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,33,55,0.05), 0 4px 12px rgba(15,33,55,0.06)',
      },
    },
  },
  plugins: [],
};
