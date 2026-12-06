/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#F8F7F3',
        paper: '#FFFFFF',
        charcoal: '#222222',
        ink: '#111111',
        beige: '#E9E3DA',
        taupe: '#A69A8C',
        // restrained accents, used only for status/feedback
        alert: '#9B2C2C',
        ok: '#2F6B4F',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // oversized editorial scale
        'display-xl': ['clamp(3.5rem, 11vw, 11rem)', { lineHeight: '0.92', letterSpacing: '-0.035em' }],
        'display-lg': ['clamp(2.75rem, 7.5vw, 7rem)', { lineHeight: '0.95', letterSpacing: '-0.03em' }],
        'display-md': ['clamp(2.25rem, 5vw, 4.5rem)', { lineHeight: '1', letterSpacing: '-0.025em' }],
      },
      letterSpacing: { wider2: '0.18em' },
      maxWidth: { page: '1680px' },
    },
  },
  plugins: [],
};
