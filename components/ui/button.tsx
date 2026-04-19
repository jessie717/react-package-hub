import * as React from 'react'

import { cn } from '@/lib/utils'

const variantClasses = {
  default: 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_10px_30px_-14px_rgba(76,99,67,0.72)]',
  outline: 'border border-border bg-card/80 text-foreground hover:bg-secondary/70',
  ghost: 'text-foreground hover:bg-secondary/70',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/85',
} as const

const sizeClasses = {
  default: 'h-11 px-5 py-2.5',
  sm: 'h-9 rounded-md px-3',
  lg: 'h-12 rounded-xl px-6 text-base',
  icon: 'h-10 w-10',
} as const

export function buttonVariants({
  variant = 'default',
  size = 'default',
  className,
}: {
  variant?: keyof typeof variantClasses
  size?: keyof typeof sizeClasses
  className?: string
} = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50',
    variantClasses[variant],
    sizeClasses[size],
    className
  )
}

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variantClasses
  size?: keyof typeof sizeClasses
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button ref={ref} className={buttonVariants({ variant, size, className })} type={type} {...props} />
  )
)

Button.displayName = 'Button'
