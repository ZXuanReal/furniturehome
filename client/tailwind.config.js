/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#F7F4EF',
        beige: '#E8DED0',
        wood: '#B69A7B',
        brown: '#76624F',
        olive: '#333A32',
        ink: '#1F241E',
        muted: '#6E685F',
        sidebar: '#141918',
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(51, 58, 50, 0.06)',
        card: '0 2px 12px -2px rgba(31, 36, 30, 0.05)',
      },
    },
  },
  plugins: [],
};
