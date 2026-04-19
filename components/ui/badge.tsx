import * as React from 'react'

import { cn } from '@/lib/utils'

const variantClasses = {
  default: 'bg-secondary text-secondary-foreground',
  accent: 'bg-accent/20 text-accent-foreground ring-1 ring-accent/30',
  outline: 'bg-background/70 text-foreground ring-1 ring-border',
} as const

export function Badge({
  className,
  variant = 'default',
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  variant?: keyof typeof variantClasses
}) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-medium tracking-wide',
        variantClasses[variant],
        className
      )}
      {...props}
    />
  )
}
