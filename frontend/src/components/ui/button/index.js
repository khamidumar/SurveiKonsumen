import { cva } from 'class-variance-authority';

export { default as Button } from './Button.vue';

/** Varian sama dengan aplikasi lama (src/components/ui/button.tsx), termasuk `neon` admin. */
export const buttonVariants = cva(
  'inline-flex min-h-touch items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:brightness-90',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        link: 'text-primary underline-offset-4 hover:underline',
        // Khusus admin (tema RetroWave): gradien neon + glow saat hover/fokus.
        neon: 'bg-neon font-semibold uppercase tracking-wider text-white hover:shadow-glow-pink-md hover:brightness-110 focus-visible:shadow-glow-pink-md active:brightness-90',
      },
      size: {
        default: 'h-11 px-5',
        sm: 'h-9 rounded-md px-3',
        lg: 'h-12 rounded-xl px-6 text-base',
        icon: 'h-11 w-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);
