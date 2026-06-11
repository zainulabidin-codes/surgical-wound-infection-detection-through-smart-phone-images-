/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: '#A8E63C',
        danger: '#F5821F',
        background: '#1C1C1C',
        surface: '#242424',
        surfaceAlt: '#2E2E2E',
        textMuted: '#9A9A9A',
        border: 'rgba(255,255,255,0.08)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
