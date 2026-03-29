/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        moss: {
          DEFAULT: '#576238',
          dark: '#3d4528',
          light: '#6e7a46',
        },
        mustard: {
          DEFAULT: '#FFD95D',
          dark: '#e6c245',
          pale: '#fff8dc',
        },
        eggshell: {
          DEFAULT: '#F0EADC',
          dark: '#e4dcc8',
          deep: '#d4c9b0',
        },
        text: {
          primary: '#2c2c1e',
          secondary: '#5c5c40',
          hint: '#8c8c6a',
        },
        danger: '#c0392b',
        'danger-pale': '#fdf0ef',
      },
      fontFamily: {
        display: ['Fraunces', 'serif'],
        sans: ['DM Sans', 'sans-serif'],
        mono: ['DM Mono', 'monospace'],
      },
      boxShadow: {
        card: '0 2px 12px rgba(87,98,56,0.07)',
        'card-hover': '0 4px 20px rgba(87,98,56,0.13)',
      },
      borderRadius: {
        card: '12px',
      },
    },
  },
  plugins: [],
};
