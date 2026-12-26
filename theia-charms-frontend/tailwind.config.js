/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          burgundy: '#6B1028', wine: '#4B1020', deepwine: '#330814', gold: '#C49A55', goldlight: '#DFBD7E',
          blush: '#F7E5E0', cream: '#FFF9F5', softpink: '#FAECE9', dark: '#2A1B1E',
        },
      },
      fontFamily: { serif: ['"Playfair Display"', 'Georgia', 'serif'], sans: ['Poppins', 'system-ui', 'sans-serif'], script: ['"Great Vibes"', 'cursive'] },
      keyframes: {
        kenburns: { '0%': { transform: 'scale(1)' }, '100%': { transform: 'scale(1.06)' } },
        heroIn: { from: { opacity: 0, transform: 'translateY(14px)' }, to: { opacity: 1, transform: 'none' } },
        pop: { '0%,100%': { transform: 'scale(1)' }, '50%': { transform: 'scale(1.3)' } },
        slideIn: { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        fadeUp: { from: { opacity: 0, transform: 'translateY(10px) scale(0.98)' }, to: { opacity: 1, transform: 'none' } },
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        waPulse: { '0%': { transform: 'scale(0.96)', opacity: 0.65 }, '75%,100%': { transform: 'scale(1.48)', opacity: 0 } },
        waGlow: { '0%,100%': { transform: 'scale(1.12)', opacity: 0.45 }, '50%': { transform: 'scale(1.24)', opacity: 0.2 } },
      },
      animation: {
        kenburns: 'kenburns 22s ease-in-out infinite alternate',
        heroIn: 'heroIn .7s cubic-bezier(.22,1,.36,1) both',
        pop: 'pop .3s ease',
        slideIn: 'slideIn .28s cubic-bezier(.22,1,.36,1)',
        fadeUp: 'fadeUp .25s cubic-bezier(.22,1,.36,1)',
        fadeIn: 'fadeIn .2s ease-out',
        waPulse: 'waPulse 2s cubic-bezier(.22,1,.36,1) infinite',
        waGlow: 'waGlow 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
