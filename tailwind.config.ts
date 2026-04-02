import type { Config } from 'tailwindcss'

export default <Partial<Config>>{
  theme: {
    extend: {
      colors: {
        gold: '#D4AF37',
        deepBlack: '#0A0A0A',
        offWhite: '#F5F5F5',
        anthracite: '#303030',
        cafe: '#4A3B32',
        brown: {
          400: '#a67c52',
          500: '#8b5a2b',
          900: '#3b2f2f'
        }
      },
      fontFamily: {
        title: ['"Playfair Display"', 'serif'],
        sans: ['Montserrat', 'sans-serif']
      }
    }
  }
}