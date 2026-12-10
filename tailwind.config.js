/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: '#03050a',
          panel: 'rgba(10, 16, 32, 0.72)',
          border: 'rgba(56, 189, 248, 0.25)',
          blue: '#00d4ff',
          purple: '#a855f7',
          pink: '#ff2a85',
        },
      },
      fontFamily: {
        display: ['Orbitron', 'Rajdhani', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        neon: '0 0 18px rgba(0, 212, 255, 0.45), inset 0 0 12px rgba(0, 212, 255, 0.15)',
        'neon-purple': '0 0 18px rgba(168, 85, 247, 0.45), inset 0 0 12px rgba(168, 85, 247, 0.15)',
      },
    },
  },
  plugins: [],
};
