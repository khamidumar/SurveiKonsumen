import { cva } from 'class-variance-authority';

export { default as Button } from './Button.vue';

/** Varian tombol bersama responden dan admin; warna mengikuti token tema aktif. */
export const buttonVariants = cva(
  'inline-flex min-h-touch items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors admin:transition-[color,background-color,box-shadow,transform] admin:duration-150 admin:active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground hover:brightness-90 admin:border admin:border-primary admin:bg-background admin:font-semibold admin:text-primary admin:shadow-nm-sm admin:hover:brightness-100 admin:active:shadow-nm-inset-sm admin:disabled:border-border admin:disabled:text-muted-foreground',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary/80 admin:bg-background admin:shadow-nm-sm admin:hover:bg-background admin:hover:text-primary admin:active:shadow-nm-inset-sm',
        outline:
          'border border-input bg-background hover:bg-accent hover:text-accent-foreground admin:border-transparent admin:shadow-nm-sm admin:hover:bg-background admin:hover:text-primary admin:active:shadow-nm-inset-sm',
        ghost: 'hover:bg-accent hover:text-accent-foreground admin:active:shadow-nm-inset-sm',
        destructive:
          'bg-destructive text-destructive-foreground hover:bg-destructive/90 admin:shadow-nm-sm admin:active:shadow-nm-inset-sm',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-11 px-5',
        sm: 'h-9 rounded-md px-3',
        lg: 'h-12 px-6 text-base',
        icon: 'h-11 w-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);
