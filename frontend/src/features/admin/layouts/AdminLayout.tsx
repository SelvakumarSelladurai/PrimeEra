import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen,
  ChevronRight,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { Wordmark } from '../../../shared/ui/Wordmark'
import { logoutAdmin } from '../api/adminApi'
import { useToast } from '../components/useToast'
import { useAdminUser } from './useAdminUser'

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'eBooks', icon: BookOpen, end: false },
  {
    to: '/admin/categories',
    label: 'Categories',
    icon: FolderTree,
    end: false,
  },
  { to: '/admin/orders', label: 'Orders', icon: Receipt, end: false },
  { to: '/admin/settings', label: 'Settings', icon: Settings, end: false },
]

export function AdminLayout({
  title,
  breadcrumbs,
  actions,
  children,
}: {
  title: string
  breadcrumbs?: readonly { label: string; to?: string }[]
  actions?: React.ReactNode
  children?: React.ReactNode
}) {
  const admin = useAdminUser()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    if (!mobileOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen])

  const logoutMutation = useMutation({
    mutationFn: logoutAdmin,
    onSettled: () => {
      queryClient.clear()
      showToast({ tone: 'info', title: 'Signed out' })
      navigate('/admin/login', { replace: true })
    },
  })

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-6 p-5">
      <div className="flex flex-col gap-7">
        <div className="flex items-center justify-between">
          <Link to="/admin" className="rounded-md">
            <Wordmark tone="dark" size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close admin menu"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-ivory/20 text-ivory lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="flex flex-col gap-1.5">
          {NAV_ITEMS.map((item) => {
            const IconComp = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-gold text-navy font-semibold'
                      : 'text-ivory/85 hover:bg-ivory/10 hover:text-ivory'
                  }`
                }
              >
                <IconComp className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-2 border-t border-ivory/15 pt-4">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex min-h-11 items-center justify-between rounded-lg px-3.5 py-2 text-sm text-ivory/85 hover:bg-ivory/10 hover:text-ivory"
        >
          <span>View Storefront</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>

        <div className="px-3.5 py-1 text-xs text-ivory/75">
          <p className="truncate font-semibold text-ivory">{admin.full_name}</p>
          <p className="truncate">{admin.email}</p>
        </div>

        <button
          type="button"
          disabled={logoutMutation.isPending}
          onClick={() => logoutMutation.mutate()}
          className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3.5 py-2 text-left text-sm font-medium text-ivory/90 hover:bg-ivory/10 hover:text-ivory disabled:opacity-60"
        >
          <LogOut className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          <span>{logoutMutation.isPending ? 'Signing out…' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-svh bg-ivory text-navy">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 bg-navy text-ivory lg:block">
        <div className="sticky top-0 h-svh overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] overflow-y-auto bg-navy text-ivory shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-navy/10 bg-surface/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open admin menu"
                aria-expanded={mobileOpen}
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-navy/15 bg-ivory text-navy lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="min-w-0">
                {breadcrumbs && breadcrumbs.length > 0 ? (
                  <nav
                    aria-label="Breadcrumb"
                    className="mb-0.5 flex flex-wrap items-center gap-1 text-xs text-ink-muted"
                  >
                    {breadcrumbs.map((crumb, idx) => (
                      <span
                        key={`${crumb.label}-${idx}`}
                        className="inline-flex items-center gap-1"
                      >
                        {idx > 0 ? (
                          <ChevronRight
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        ) : null}
                        {crumb.to ? (
                          <Link
                            to={crumb.to}
                            className="hover:text-navy hover:underline"
                          >
                            {crumb.label}
                          </Link>
                        ) : (
                          <span>{crumb.label}</span>
                        )}
                      </span>
                    ))}
                  </nav>
                ) : null}
                <h1 className="truncate text-xl text-navy sm:text-2xl">
                  {title}
                </h1>
              </div>
            </div>

            {actions ? (
              <div className="flex flex-wrap items-center gap-2.5">
                {actions}
              </div>
            ) : null}
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 outline-none sm:px-8 sm:py-8"
        >
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  )
}
