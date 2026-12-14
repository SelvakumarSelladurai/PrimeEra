import type { ReactNode } from 'react'
import { motion, type HTMLMotionProps } from 'motion/react'

type ButtonVariant = 'primary' | 'gold' | 'secondary' | 'ghost'
type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-navy text-ivory border border-navy hover:bg-navy/92 shadow-[0_8px_24px_-12px_rgba(16,27,45,0.45)]',
  gold: 'bg-gold text-navy border border-gold hover:bg-[#dec38d] shadow-[0_10px_28px_-12px_rgba(214,183,122,0.55)]',
  secondary:
    'bg-surface text-navy border border-navy/20 hover:border-navy/45 hover:bg-ivory',
  ghost: 'bg-transparent text-navy border border-transparent hover:bg-navy/5',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-10 px-4 py-2 text-sm',
  md: 'min-h-11 px-5 py-2.5 text-sm sm:text-base',
  lg: 'min-h-12 px-7 py-3.5 text-base',
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <motion.button
      type={type}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-display font-semibold tracking-tight whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  )
}
