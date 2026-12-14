import {
  BookOpen,
  Briefcase,
  Compass,
  GraduationCap,
  Repeat,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react'
import type { IconName } from '../../types/landing'

interface IconProps {
  name: IconName
  className?: string
}

export function Icon({ name, className = 'h-5 w-5' }: IconProps) {
  switch (name) {
    case 'zap':
      return <Zap className={className} aria-hidden="true" />
    case 'book-open':
      return <BookOpen className={className} aria-hidden="true" />
    case 'shield-check':
      return <ShieldCheck className={className} aria-hidden="true" />
    case 'user-check':
      return <UserCheck className={className} aria-hidden="true" />
    case 'graduation-cap':
      return <GraduationCap className={className} aria-hidden="true" />
    case 'briefcase':
      return <Briefcase className={className} aria-hidden="true" />
    case 'repeat':
      return <Repeat className={className} aria-hidden="true" />
    case 'compass':
      return <Compass className={className} aria-hidden="true" />
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />
  }
}
