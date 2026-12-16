import { useQuery } from '@tanstack/react-query'
import {
  Archive,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileEdit,
  FolderTree,
  IndianRupee,
  Plus,
  Receipt,
  Star,
} from 'lucide-react'
import { Link } from 'react-router'
import { formatMinorCurrency } from '../../../shared/utils/currency'
import { fetchAdminDashboard } from '../api/adminApi'
import { StatusBadge } from '../components/StatusBadge'
import { AdminLayout } from '../layouts/AdminLayout'

export function AdminDashboardPage() {
  const dashboardQuery = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: fetchAdminDashboard,
  })

  const data = dashboardQuery.data

  const summaryCards = data
    ? [
        {
          label: 'Total eBooks',
          value: data.summary.total_books,
          icon: BookOpen,
        },
        {
          label: 'Published',
          value: data.summary.published_books,
          icon: CheckCircle2,
        },
        {
          label: 'Drafts',
          value: data.summary.draft_books,
          icon: FileEdit,
        },
        {
          label: 'Archived',
          value: data.summary.archived_books,
          icon: Archive,
        },
        {
          label: 'Total Categories',
          value: data.summary.total_categories,
          icon: FolderTree,
        },
        {
          label: 'Featured eBooks',
          value: data.summary.featured_books,
          icon: Star,
        },
        {
          label: 'Paid Orders',
          value: data.summary.paid_orders_count ?? 0,
          icon: Receipt,
        },
        {
          label: 'Revenue',
          value: formatMinorCurrency(
            data.summary.paid_revenue_minor ?? 0,
            'INR',
          ),
          icon: IndianRupee,
        },
      ]
    : []

  return (
    <AdminLayout
      title="Dashboard"
      breadcrumbs={[{ label: 'Admin' }, { label: 'Dashboard' }]}
      actions={
        <Link
          to="/admin/products/new"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-ivory hover:bg-navy/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add New eBook</span>
        </Link>
      }
    >
      {dashboardQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((slot) => (
            <div
              key={slot}
              className="h-28 animate-pulse rounded-xl border border-navy/10 bg-surface"
            />
          ))}
        </div>
      ) : dashboardQuery.isError ? (
        <div className="rounded-xl border border-red-200 bg-surface p-6">
          <p className="font-semibold text-navy">
            Unable to load dashboard summary.
          </p>
          <button
            type="button"
            onClick={() => void dashboardQuery.refetch()}
            className="mt-3 inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-ivory"
          >
            Retry
          </button>
        </div>
      ) : data ? (
        <div className="flex flex-col gap-8">
          {/* Summary Cards */}
          <section aria-label="Catalog summary">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {summaryCards.map((card) => {
                const IconComp = card.icon
                return (
                  <div
                    key={card.label}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-navy/12 bg-surface p-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between text-ink-muted">
                      <span className="text-xs font-semibold uppercase tracking-wider">
                        {card.label}
                      </span>
                      <IconComp
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="font-display text-3xl font-bold text-navy">
                      {card.value}
                    </p>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Quick Actions */}
          <section aria-labelledby="quick-actions-heading">
            <h2
              id="quick-actions-heading"
              className="mb-3 text-base font-bold text-navy"
            >
              Quick Actions
            </h2>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/admin/products/new"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-navy/15 bg-surface px-4 py-2 text-sm font-semibold text-navy hover:border-navy"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add new eBook</span>
              </Link>
              <Link
                to="/admin/categories"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-navy/15 bg-surface px-4 py-2 text-sm font-semibold text-navy hover:border-navy"
              >
                <FolderTree className="h-4 w-4" aria-hidden="true" />
                <span>Manage categories</span>
              </Link>
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-navy/15 bg-surface px-4 py-2 text-sm font-semibold text-navy hover:border-navy"
              >
                <span>View storefront</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </section>

          {/* Lists Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recently Updated */}
            <section
              aria-labelledby="recent-updated-heading"
              className="rounded-xl border border-navy/12 bg-surface p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2
                  id="recent-updated-heading"
                  className="text-lg font-bold text-navy"
                >
                  Recently Updated eBooks
                </h2>
                <Link
                  to="/admin/products"
                  className="text-xs font-semibold text-navy underline underline-offset-4"
                >
                  View all
                </Link>
              </div>
              {data.recently_updated.length === 0 ? (
                <div className="rounded-lg border border-dashed border-navy/20 bg-ivory p-6 text-center">
                  <p className="text-sm font-medium text-navy">No eBooks yet</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Create your first category and draft eBook to begin.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-navy/10">
                  {data.recently_updated.map((book) => (
                    <li
                      key={book.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/admin/products/${book.id}/edit`}
                          className="block truncate font-semibold text-navy hover:underline"
                        >
                          {book.title}
                        </Link>
                        <p className="text-xs text-ink-muted">
                          {book.category_title} ·{' '}
                          {formatMinorCurrency(book.price_minor, 'INR')}
                        </p>
                      </div>
                      <StatusBadge status={book.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Recently Published */}
            <section
              aria-labelledby="recent-published-heading"
              className="rounded-xl border border-navy/12 bg-surface p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2
                  id="recent-published-heading"
                  className="text-lg font-bold text-navy"
                >
                  Recently Published
                </h2>
              </div>
              {data.recently_published.length === 0 ? (
                <div className="rounded-lg border border-dashed border-navy/20 bg-ivory p-6 text-center">
                  <p className="text-sm font-medium text-navy">
                    No published eBooks yet
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Published titles appear here and on the public storefront.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-navy/10">
                  {data.recently_published.map((book) => (
                    <li
                      key={book.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/admin/products/${book.id}/edit`}
                          className="block truncate font-semibold text-navy hover:underline"
                        >
                          {book.title}
                        </Link>
                        <p className="text-xs text-ink-muted">
                          /books/{book.slug} ·{' '}
                          {formatMinorCurrency(book.price_minor, 'INR')}
                        </p>
                      </div>
                      <a
                        href={`/books/${book.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md border border-navy/15 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-ivory"
                      >
                        <span>Open</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Recent Admin Activity */}
          <section
            aria-labelledby="recent-activity-heading"
            className="rounded-xl border border-navy/12 bg-surface p-5"
          >
            <h2
              id="recent-activity-heading"
              className="mb-4 text-lg font-bold text-navy"
            >
              Recent Admin Activity
            </h2>
            {data.recent_activity.length === 0 ? (
              <p className="text-sm text-ink-muted">
                No recorded activity yet.
              </p>
            ) : (
              <ul className="divide-y divide-navy/10">
                {data.recent_activity.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-col justify-between gap-1 py-2.5 text-sm sm:flex-row sm:items-center"
                  >
                    <div>
                      <span className="font-medium text-navy">
                        {entry.summary}
                      </span>
                      <span className="ml-2 rounded bg-ivory px-2 py-0.5 text-xs font-mono text-ink-muted">
                        {entry.action}
                      </span>
                    </div>
                    <span className="text-xs text-ink-muted">
                      {new Date(entry.created_at).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </AdminLayout>
  )
}
