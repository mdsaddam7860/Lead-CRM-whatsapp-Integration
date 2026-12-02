/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      fontSize: {
        '2xs': ['0.7rem', { lineHeight: '0.95rem' }],     // ~11.2px
        'xs': ['0.775rem', { lineHeight: '1.15rem' }],    // ~12.4px
        'sm': ['0.865rem', { lineHeight: '1.3rem' }],     // ~13.8px
        'base': ['0.95rem', { lineHeight: '1.45rem' }],   // ~15.2px
        'lg': ['1.075rem', { lineHeight: '1.55rem' }],   // ~17.2px
        'xl': ['1.2rem', { lineHeight: '1.65rem' }],      // ~19.2px
        '2xl': ['1.45rem', { lineHeight: '1.85rem' }],    // ~23.2px
        '3xl': ['1.85rem', { lineHeight: '2.15rem' }],    // ~29.6px
      },
    },
  },
  plugins: [],
}
