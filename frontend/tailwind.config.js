/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Spectral"', 'Georgia', 'serif'],
        sans: ['"Manrope"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        velvet: {
          950: '#0B1723',
          900: '#122334',
          800: '#1A3147',
          700: '#24415C',
          mist: '#B8C7D6',
          muted: '#8FA5BA',
          light: '#D8E2EC',
        },
        brass: {
          50: '#FBF6EA',
          100: '#F4E9CE',
          300: '#E2C686',
          400: '#D4B26A',
          500: '#C5A257',
          600: '#A8843E',
          700: '#7D6027',
          800: '#654C1D',
        },
        pearl: {
          50: '#FBF9F5',
          100: '#F8F6F1',
          200: '#ECE7DC',
          300: '#DDD6C8',
          400: '#C6BDAC',
        },
        ink: {
          900: '#122334',
          700: '#344250',
          600: '#4C5864',
          500: '#5A6570',
        },
        garnet: {
          50: '#FDF6F5',
          200: '#E8C5C2',
          700: '#9E2A2B',
          800: '#7F1D1D',
          body: '#5C3A3A',
        },
        ochre: {
          50: '#FCF6EE',
          200: '#EBD2B4',
          700: '#9A4310',
          800: '#7B340B',
        },
        cobalt: {
          50: '#EFF3FA',
          200: '#C5D4EE',
          700: '#1E468A',
          800: '#16356B',
        },
        pine: {
          50: '#EEF7F2',
          200: '#BBDCC9',
          700: '#0E6245',
        },
      },
    },
  },
  plugins: [],
};
