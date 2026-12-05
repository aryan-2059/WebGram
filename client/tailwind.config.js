/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        limebrand: {
          400: '#a3e635',
          500: '#84cc16',
          600: '#65a30d',
        },
      },
    },
  },
  plugins: [],
};
