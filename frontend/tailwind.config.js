/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bellflower: {
          50:  '#f3f4ff',
          100: '#e5e7fc',
          200: '#cdd1f7',
          300: '#b0b5f0',
          400: '#9299e4',
          500: '#787ed0',
          600: '#6165b5',
          700: '#4e5194',
        },
        petal: {
          50:  '#fff5f7',
          100: '#ffe8ed',
          200: '#ffd0da',
          300: '#fda4b6',
          400: '#f8708c',
        },
      },
      borderRadius: {
        'xl':  '0.75rem',
        '2xl': '1rem',
        '3xl': '1.25rem',
      },
      boxShadow: {
        'dreamy': '0 4px 24px -4px rgba(146, 153, 224, 0.25)',
        'dreamy-lg': '0 8px 40px -6px rgba(146, 153, 224, 0.3)',
        'soft': '0 2px 12px -2px rgba(0, 0, 0, 0.06)',
      },
    },
  },
  plugins: [],
}
