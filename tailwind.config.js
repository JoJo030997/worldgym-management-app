import { tokens } from './src/tailwind.tokens.js';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        emerald: tokens.emerald,
        slate: tokens.slate,
      },
      fontFamily: tokens.fontFamily,
    },
  },
  plugins: [],
}
