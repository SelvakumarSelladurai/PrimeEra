import { useQuery } from '@tanstack/react-query'
import { Navigate, Outlet, useLocation } from 'react-router'
import { fetchCurrentAdmin } from '../api/adminApi'

export function RequireAdmin() {
  const location = useLocation()
  const authQuery = useQuery({
    queryKey: ['admin-me'],
    queryFn: fetchCurrentAdmin,
    retry: false,
    staleTime: 60_000,
  })

  if (authQuery.isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-ivory p-6">
        <div className="flex w-full max-w-sm flex-col gap-3 rounded-2xl border border-navy/10 bg-surface p-6 text-center shadow-sm">
          <div className="mx-auto h-5 w-32 animate-pulse rounded bg-navy/10" />
          <p className="text-sm text-ink-muted">
            Verifying administrator session…
          </p>
        </div>
      </div>
    )
  }

  if (authQuery.isError || !authQuery.data) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    )
  }

  return <Outlet context={{ admin: authQuery.data }} />
}
