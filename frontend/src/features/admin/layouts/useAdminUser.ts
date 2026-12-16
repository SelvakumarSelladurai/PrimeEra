import { useOutletContext } from 'react-router'
import type { AdminUser } from '../../../types/admin'

export interface AdminOutletContext {
  admin: AdminUser
}

export function useAdminUser(): AdminUser {
  const ctx = useOutletContext<AdminOutletContext>()
  return ctx.admin
}
