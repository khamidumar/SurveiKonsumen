import animate from 'tailwindcss-animate';
import plugin from 'tailwindcss/plugin';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  // hover: hanya aktif di perangkat yang punya hover; di HP warna tidak tertinggal setelah diketuk.
  future: { hoverOnlyWhenSupported: true },
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    container: {
      center: true,
      padding: '1rem',
      screens: { '2xl': '1200px' },
    },
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        // Latar halaman responden (abu sangat muda) agar kartu putih terbaca tanpa bayangan.
        surface: 'hsl(var(--surface))',
        foreground: 'hsl(var(--foreground))',
        primary: { DEFAULT: 'hsl(var(--primary))', foreground: 'hsl(var(--primary-foreground))' },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
        accent: { DEFAULT: 'hsl(var(--accent))', foreground: 'hsl(var(--accent-foreground))' },
        popover: { DEFAULT: 'hsl(var(--card))', foreground: 'hsl(var(--card-foreground))' },
        card: { DEFAULT: 'hsl(var(--card))', foreground: 'hsl(var(--card-foreground))' },
        success: { DEFAULT: 'hsl(var(--success))', foreground: 'hsl(var(--success-foreground))' },
        warning: { DEFAULT: 'hsl(var(--warning))', foreground: 'hsl(var(--warning-foreground))' },
        info: { DEFAULT: 'hsl(var(--info))', foreground: 'hsl(var(--info-foreground))' },
        // Sidebar admin (warna dasar yang sama dengan halaman); token hanya di admin-theme.css.
        sidebar: {
          DEFAULT: 'hsl(var(--sidebar))',
          foreground: 'hsl(var(--sidebar-foreground))',
          muted: 'hsl(var(--sidebar-muted))',
          active: 'hsl(var(--sidebar-active))',
          mark: 'hsl(var(--sidebar-mark))',
        },
      },
      borderRadius: {
        xl: 'calc(var(--radius) + 4px)',
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      // rem agar ikut skala admin desktop (33 px); di root 16 px tetap 44 px.
      minHeight: { touch: '2.75rem' },
      minWidth: { touch: '2.75rem' },
      transitionDuration: { DEFAULT: '200ms' },
      // Bayangan neumorphism admin; nilainya (dua lapis, statis) ada di admin-theme.css.
      boxShadow: {
        nm: 'var(--nm-raised)',
        'nm-sm': 'var(--nm-raised-sm)',
        'nm-inset': 'var(--nm-inset)',
        'nm-inset-sm': 'var(--nm-inset-sm)',
        'nm-side': 'var(--nm-side)',
        'nm-head': 'var(--nm-head)',
      },
    },
  },
  plugins: [
    animate,
    // Varian `admin:` hanya aktif di dalam `.theme-admin`, jadi komponen bersama tidak bocor ke responden.
    plugin(({ addVariant }) => addVariant('admin', '.theme-admin &')),
    // Varian `stamp:` hanya aktif di halaman responden (kelas `theme-stamp` pada <html>).
    plugin(({ addVariant }) => addVariant('stamp', '.theme-stamp &')),
  ],
};
