import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../utils/cn.ts'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg border text-sm font-semibold transition-[background-color,border-color,transform,color] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 disabled:active:scale-100',
  {
    variants: {
      variant: {
        primary: 'border-brand bg-brand text-white hover:border-brand-strong hover:bg-brand-strong',
        secondary: 'border-line bg-surface text-ink hover:border-ink/20 hover:bg-canvas',
        ghost: 'border-transparent bg-transparent text-ink hover:bg-canvas',
        danger: 'border-danger bg-danger text-white hover:border-[#a32630] hover:bg-[#a32630]',
        quality: 'border-quality bg-quality text-white hover:border-[#54439a] hover:bg-[#54439a]',
        storage: 'border-storage bg-storage text-white hover:border-[#0c5e58] hover:bg-[#0c5e58]',
      },
      size: {
        sm: 'h-8 px-3',
        md: 'h-10 px-4',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export function Button({
  className,
  variant,
  size,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
