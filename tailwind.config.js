/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        pink: {
          50:  '#FFF0F5',
          100: '#FFE4EF',
          200: '#F8BBD0',
          300: '#F48FB1',
          400: '#F06292',
          500: '#EC407A',
          600: '#E91E63',
          700: '#C2185B',
          800: '#AD1457',
          900: '#880E4F',
        },
        lavender: {
          50:  '#F8F4FF',
          100: '#EDE7F6',
          200: '#D1C4E9',
          300: '#B39DDB',
          400: '#9575CD',
          500: '#7C4DFF',
          600: '#673AB7',
          700: '#512DA8',
        },
        cream: {
          50:  '#FFFDF8',
          100: '#FFFAF0',
          200: '#FFF8E1',
        },
        glass: 'rgba(255,255,255,0.25)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Inter', 'sans-serif'],
      },
      backdropBlur: {
        xs: '2px',
        xl: '20px',
        '2xl': '40px',
      },
      boxShadow: {
        'soft':     '0 4px 24px rgba(244, 114, 182, 0.12)',
        'pink':     '0 8px 32px rgba(244, 114, 182, 0.25)',
        'glass':    '0 8px 32px rgba(31, 38, 135, 0.08)',
        'card':     '0 2px 16px rgba(0,0,0,0.06)',
        'glow':     '0 0 20px rgba(244, 114, 182, 0.4)',
        'inner-soft': 'inset 0 1px 4px rgba(255,255,255,0.6)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      animation: {
        'float':        'float 6s ease-in-out infinite',
        'pulse-soft':   'pulse-soft 3s ease-in-out infinite',
        'shimmer':      'shimmer 2s linear infinite',
        'slide-up':     'slide-up 0.4s ease-out',
        'fade-in':      'fade-in 0.3s ease-out',
        'scale-in':     'scale-in 0.2s ease-out',
        'bounce-soft':  'bounce-soft 2s infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.7' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'slide-up': {
          '0%':   { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',    opacity: '1' },
        },
        'fade-in': {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%':   { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)',   opacity: '1' },
        },
        'bounce-soft': {
          '0%, 100%': { transform: 'translateY(-5%)', animationTimingFunction: 'cubic-bezier(0.8,0,1,1)' },
          '50%':      { transform: 'translateY(0)',    animationTimingFunction: 'cubic-bezier(0,0,0.2,1)' },
        },
      },
      backgroundImage: {
        'gradient-pink':    'linear-gradient(135deg, #FFF0F5 0%, #F8BBD0 50%, #EDE7F6 100%)',
        'gradient-hero':    'linear-gradient(135deg, #FCE4EC 0%, #F8BBD0 30%, #EDE7F6 70%, #E8EAF6 100%)',
        'gradient-card':    'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(248,187,208,0.1) 100%)',
        'gradient-sidebar': 'linear-gradient(180deg, #FFF0F5 0%, #FCE4EC 100%)',
        'shimmer-bg':       'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
      },
    },
  },
  plugins: [],
};
