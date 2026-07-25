/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Every colour and font here resolves to a CSS custom property declared
      // once in src/app/globals.css. Swapping the red or a font is a one line
      // edit in that file and nothing else.
      colors: {
        punk: {
          red: 'var(--punk-red)',
          'red-dk': 'var(--punk-red-dk)',
          black: 'var(--punk-black)',
          paper: 'var(--punk-paper)',
          grey: 'var(--punk-grey)',
          ink: 'var(--punk-ink)',
        },
      },
      fontFamily: {
        brush: 'var(--font-brush)',
        heavy: 'var(--font-heavy)',
        body: 'var(--font-body)',
      },
    },
  },
  plugins: [],
};
