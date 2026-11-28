/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['"Quintessential"', '"Bonheur Royale"', '"Snell Roundhand"', '"Dancing Script"', 'cursive'],
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Courier New', 'monospace'],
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
        },
        navy: {
          950: '#050814',
          900: '#0A0F24',
          850: '#0F172A',
          800: '#151F38',
          750: '#1A2644',
          700: '#233256',
          600: '#334155',
          500: '#475569',
        },
        primary: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
          950: '#1E1B4B',
        },
        purpleAccent: {
          400: '#C084FC',
          500: '#A855F7',
          600: '#9333EA',
          700: '#7E22CE',
        },
        cyanAccent: {
          400: '#38BDF8',
          500: '#0EA5E9',
          600: '#0284C7',
        }
      },
      boxShadow: {
        'glow-indigo': '0 0 25px -5px rgba(99, 102, 241, 0.4)',
        'glow-purple': '0 0 25px -5px rgba(168, 85, 247, 0.4)',
        'glow-cyan': '0 0 25px -5px rgba(14, 165, 233, 0.4)',
        'card': '0 4px 20px -2px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(0, 0, 0, 0.05)',
        'card-hover': '0 10px 30px -5px rgba(37, 122, 149, 0.2), 0 0 0 1px rgba(37, 122, 149, 0.3)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-glow': 'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(37, 122, 149, 0.15), transparent)',
        'card-gradient': 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(245, 242, 234, 0.8) 100%)',
      }
    },
  },
  plugins: [],
}
