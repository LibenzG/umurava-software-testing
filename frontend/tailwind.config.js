/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Rwandan-inspired palette
        rwanda: {
          green: {
            DEFAULT: '#0F5132',
            light: '#198754',
            dark: '#0A3622',
            50: '#F0FDF4',
            100: '#DCFCE7',
            500: '#10B981',
            700: '#047857',
            800: '#065F46',
            900: '#064E3B',
          },
          yellow: {
            DEFAULT: '#F59E0B',
            light: '#FBBF24',
            dark: '#D97706',
            50: '#FFFBEB',
            100: '#FEF3C7',
          },
          blue: {
            DEFAULT: '#00A3E0',
            light: '#38BDF8',
            dark: '#0284C7',
          },
          sand: {
            50: '#FAF8F5',
            100: '#F5F0E8',
            200: '#E8DFD1',
          }
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      }
    },
  },
  plugins: [],
};
