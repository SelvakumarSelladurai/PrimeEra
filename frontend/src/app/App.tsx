import { lazy, Suspense, useLayoutEffect, useState } from 'react'
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { RefreshCw } from 'lucide-react'
import {
  Link,
  Route,
  Routes,
  useLocation,
  useNavigationType,
  useParams,
} from 'react-router'
import { seo } from '../config/seo'
import { ToastProvider } from '../features/admin/components/ToastContext'
import { LandingPage } from '../features/landing/LandingPage'
import { Storefront } from '../features/storefront/Storefront'
import {
  fetchPublicCategories,
  fetchPublicProductBySlug,
} from '../features/storefront/api/catalog'
import { ApiError } from '../shared/api/http'
import { Button } from '../shared/ui/Button'
import { Wordmark } from '../shared/ui/Wordmark'

const AdminLoginPage = lazy(() =>
  import('../features/admin/auth/AdminLoginPage').then((m) => ({
    default: m.AdminLoginPage,
  })),
)
const RequireAdmin = lazy(() =>
  import('../features/admin/auth/RequireAdmin').then((m) => ({
    default: m.RequireAdmin,
  })),
)
const AdminDashboardPage = lazy(() =>
  import('../features/admin/dashboard/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
)
const AdminProductsPage = lazy(() =>
  import('../features/admin/products/AdminProductsPage').then((m) => ({
    default: m.AdminProductsPage,
  })),
)
const AdminProductEditorPage = lazy(() =>
  import('../features/admin/products/AdminProductEditorPage').then((m) => ({
    default: m.AdminProductEditorPage,
  })),
)
const AdminProductPreviewPage = lazy(() =>
  import('../features/admin/products/AdminProductPreviewPage').then((m) => ({
    default: m.AdminProductPreviewPage,
  })),
)
const AdminCategoriesPage = lazy(() =>
  import('../features/admin/categories/AdminCategoriesPage').then((m) => ({
    default: m.AdminCategoriesPage,
  })),
)
const AdminSettingsPage = lazy(() =>
  import('../features/admin/settings/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  })),
)
const AdminOrdersPage = lazy(() =>
  import('../features/admin/orders/AdminOrdersPage').then((m) => ({
    default: m.AdminOrdersPage,
  })),
)
const DownloadPage = lazy(() =>
  import('../features/checkout/DownloadPage').then((m) => ({
    default: m.DownloadPage,
  })),
)
const ResendDownloadPage = lazy(() =>
  import('../features/checkout/ResendDownloadPage').then((m) => ({
    default: m.ResendDownloadPage,
  })),
)
const LegalPage = lazy(() =>
  import('../features/legal/LegalPage').then((m) => ({
    default: m.LegalPage,
  })),
)

function NotFoundPage() {
  return (
    <div className="flex min-h-svh flex-col bg-ivory px-4 py-12 text-navy sm:px-6">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between">
        <Link to="/" className="rounded-md" aria-label="PrimeEra home">
          <Wordmark tone="light" size="md" />
        </Link>
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center py-12 text-center"
      >
        <p className="font-mono text-xs font-semibold tracking-widest text-navy/75 uppercase">
          Error 404
        </p>
        <h1 className="mt-3 text-3xl text-navy">Page not found</h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">
          The page you are looking for is unavailable or may have been moved.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex min-h-11 items-center justify-center rounded-lg bg-navy px-6 py-3 font-display text-sm font-semibold text-ivory transition-colors hover:bg-navy/90"
        >
          Return to PrimeEra
        </Link>
      </main>
    </div>
  )
}

function PublicRouteLoader() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-ivory p-6">
      <div className="flex w-full max-w-sm flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-surface p-8 text-center">
        <div className="h-5 w-36 animate-pulse rounded bg-navy/10" />
        <p className="text-sm text-ink-muted">Loading PrimeEra…</p>
      </div>
    </div>
  )
}

function PublicRouteError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-svh items-center justify-center bg-ivory p-6">
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-navy/15 bg-surface p-8 text-center">
        <h1 className="text-2xl text-navy">Unable to load page</h1>
        <p className="text-sm text-ink-muted">
          We could not reach the catalog right now. Please try again.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="primary" size="sm" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-lg border border-navy/25 px-4 py-2 text-sm font-semibold text-navy hover:bg-ivory"
          >
            Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  )
}

function BookRoute() {
  const { slug } = useParams<{ slug: string }>()
  const bookQuery = useQuery({
    queryKey: ['public-product', slug],
    queryFn: () => fetchPublicProductBySlug(slug!),
    enabled: Boolean(slug),
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status === 404) && failureCount < 1,
  })

  useLayoutEffect(() => {
    if (bookQuery.data) {
      document.title =
        bookQuery.data.seoTitle || `${bookQuery.data.title} | PrimeEra`
    }
  }, [bookQuery.data])

  if (bookQuery.isLoading) {
    return <PublicRouteLoader />
  }

  if (bookQuery.isError) {
    if (bookQuery.error instanceof ApiError && bookQuery.error.status === 404) {
      return <NotFoundPage />
    }
    return <PublicRouteError onRetry={() => void bookQuery.refetch()} />
  }

  return bookQuery.data ? (
    <LandingPage key={bookQuery.data.id} product={bookQuery.data} />
  ) : (
    <NotFoundPage />
  )
}

function CategoryRoute() {
  const { slug } = useParams<{ slug: string }>()
  const categoriesQuery = useQuery({
    queryKey: ['public-categories'],
    queryFn: fetchPublicCategories,
  })

  if (categoriesQuery.isLoading) {
    return <PublicRouteLoader />
  }

  if (categoriesQuery.isError) {
    return <PublicRouteError onRetry={() => void categoriesQuery.refetch()} />
  }

  const category = (categoriesQuery.data ?? []).find(
    (item) => item.slug === slug,
  )
  return category ? <Storefront category={category} /> : <NotFoundPage />
}

function AdminRouteSuspense({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PublicRouteLoader />}>{children}</Suspense>
}

export function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            refetchOnWindowFocus: true,
          },
        },
      }),
  )

  const { pathname } = useLocation()
  const navigation = useNavigationType()

  useLayoutEffect(() => {
    const main = document.querySelector('main')
    const heading = main?.querySelector('h1')?.textContent?.trim()
    document.title =
      pathname === '/'
        ? seo.title
        : heading
          ? `${heading} | PrimeEra`
          : 'PrimeEra'

    const isPrivateRoute =
      pathname.startsWith('/admin') ||
      pathname.startsWith('/downloads') ||
      pathname.startsWith('/resend-download')
    const robotsMeta = document.querySelector('meta[name="robots"]')
    if (isPrivateRoute && robotsMeta) {
      robotsMeta.setAttribute('content', 'noindex, nofollow')
    }

    if (navigation === 'PUSH') {
      window.scrollTo({ top: 0, behavior: 'instant' })
      main?.focus({ preventScroll: true })
    }
  }, [pathname, navigation])

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="user">
            <Routes>
              <Route path="/" element={<Storefront home />} />
              <Route path="/books" element={<Storefront />} />
              <Route path="/books/:slug" element={<BookRoute />} />
              <Route path="/category/:slug" element={<CategoryRoute />} />
              <Route
                path="/downloads/:token"
                element={
                  <AdminRouteSuspense>
                    <DownloadPage />
                  </AdminRouteSuspense>
                }
              />
              <Route
                path="/resend-download"
                element={
                  <AdminRouteSuspense>
                    <ResendDownloadPage />
                  </AdminRouteSuspense>
                }
              />
              <Route
                path="/privacy"
                element={
                  <AdminRouteSuspense>
                    <LegalPage kind="privacy" />
                  </AdminRouteSuspense>
                }
              />
              <Route
                path="/terms"
                element={
                  <AdminRouteSuspense>
                    <LegalPage kind="terms" />
                  </AdminRouteSuspense>
                }
              />
              <Route
                path="/refund-policy"
                element={
                  <AdminRouteSuspense>
                    <LegalPage kind="refund" />
                  </AdminRouteSuspense>
                }
              />

              <Route
                path="/admin/login"
                element={
                  <AdminRouteSuspense>
                    <AdminLoginPage />
                  </AdminRouteSuspense>
                }
              />
              <Route
                path="/admin"
                element={
                  <AdminRouteSuspense>
                    <RequireAdmin />
                  </AdminRouteSuspense>
                }
              >
                <Route
                  index
                  element={
                    <AdminRouteSuspense>
                      <AdminDashboardPage />
                    </AdminRouteSuspense>
                  }
                />
                <Route
                  path="products"
                  element={
                    <AdminRouteSuspense>
                      <AdminProductsPage />
                    </AdminRouteSuspense>
                  }
                />
                <Route
                  path="products/new"
                  element={
                    <AdminRouteSuspense>
                      <AdminProductEditorPage />
                    </AdminRouteSuspense>
                  }
                />
                <Route
                  path="products/:id/edit"
                  element={
                    <AdminRouteSuspense>
                      <AdminProductEditorPage />
                    </AdminRouteSuspense>
                  }
                />
                <Route
                  path="products/:id/preview"
                  element={
                    <AdminRouteSuspense>
                      <AdminProductPreviewPage />
                    </AdminRouteSuspense>
                  }
                />
                <Route
                  path="categories"
                  element={
                    <AdminRouteSuspense>
                      <AdminCategoriesPage />
                    </AdminRouteSuspense>
                  }
                />
                <Route
                  path="orders"
                  element={
                    <AdminRouteSuspense>
                      <AdminOrdersPage />
                    </AdminRouteSuspense>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <AdminRouteSuspense>
                      <AdminSettingsPage />
                    </AdminRouteSuspense>
                  }
                />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </MotionConfig>
        </LazyMotion>
      </ToastProvider>
    </QueryClientProvider>
  )
}
