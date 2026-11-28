/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Quintessential"', '"Bonheur Royale"', '"Snell Roundhand"', 'cursive'],
      },
      colors: {
        canvas: '#F5F2EA',
        secondaryBg: '#D4CA99',
        card: '#FFFFFF',
        cerulean: {
          DEFAULT: '#257A95',
          hover: '#185D73',
        },
        vermilion: {
          DEFAULT: '#B52B20',
          hover: '#962219',
        },
        highlight: '#D3A6B3',
        borderMuted: '#A6ABA3',
        ink: '#292B2B',
        warmGray: '#919193',
        brand: {
          50: '#F5F2EA',
          100: '#D4CA99',
          500: '#257A95',
          600: '#257A95',
          700: '#185D73',
          900: '#292B2B',
        }
      }
    },
  },
  plugins: [],
}
