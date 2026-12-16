import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  Plus,
  RotateCcw,
  Search,
  Star,
} from 'lucide-react'
import { Link } from 'react-router'
import { ApiError } from '../../../shared/api/http'
import { formatMinorCurrency } from '../../../shared/utils/currency'
import type { AdminProductSummary, ProductStatus } from '../../../types/admin'
import {
  archiveAdminProduct,
  fetchAdminCategories,
  fetchAdminProducts,
  publishAdminProduct,
  resolveAdminAssetUrl,
  restoreAdminProduct,
  unpublishAdminProduct,
  updateAdminProduct,
} from '../api/adminApi'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { StatusBadge } from '../components/StatusBadge'
import { useToast } from '../components/useToast'
import { AdminLayout } from '../layouts/AdminLayout'

type PendingAction =
  | { type: 'publish'; book: AdminProductSummary }
  | { type: 'unpublish'; book: AdminProductSummary }
  | { type: 'archive'; book: AdminProductSummary }
  | { type: 'restore'; book: AdminProductSummary }

const PAGE_SIZE = 10

export function AdminProductsPage() {
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  const [q, setQ] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState<ProductStatus | ''>('')
  const [featuredFilter, setFeaturedFilter] = useState<'' | 'true' | 'false'>(
    '',
  )
  const [sortBy, setSortBy] = useState<
    'updated_at' | 'created_at' | 'title' | 'price_minor'
  >('updated_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [offset, setOffset] = useState(0)
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)

  const categoriesQuery = useQuery({
    queryKey: ['admin-categories'],
    queryFn: fetchAdminCategories,
  })

  const productsQuery = useQuery({
    queryKey: [
      'admin-products',
      { q, categoryId, status, featuredFilter, sortBy, sortDir, offset },
    ],
    queryFn: () =>
      fetchAdminProducts({
        q,
        category_id: categoryId || undefined,
        status: status || undefined,
        featured: featuredFilter === '' ? undefined : featuredFilter === 'true',
        sort_by: sortBy,
        sort_dir: sortDir,
        limit: PAGE_SIZE,
        offset,
      }),
  })

  async function invalidateAllProductCaches() {
    await queryClient.invalidateQueries({ queryKey: ['admin-products'] })
    await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
    await queryClient.invalidateQueries({ queryKey: ['public-products'] })
    await queryClient.invalidateQueries({ queryKey: ['public-product'] })
    await queryClient.invalidateQueries({ queryKey: ['public-categories'] })
  }

  const actionMutation = useMutation({
    mutationFn: async (action: PendingAction) => {
      switch (action.type) {
        case 'publish':
          return publishAdminProduct(action.book.id)
        case 'unpublish':
          return unpublishAdminProduct(action.book.id)
        case 'archive':
          return archiveAdminProduct(action.book.id)
        case 'restore':
          return restoreAdminProduct(action.book.id)
      }
    },
    onSuccess: async (updated, vars) => {
      await invalidateAllProductCaches()
      const titles: Record<PendingAction['type'], string> = {
        publish: 'eBook published',
        unpublish: 'eBook moved to draft',
        archive: 'eBook archived',
        restore: 'eBook restored to draft',
      }
      showToast({
        tone: 'success',
        title: titles[vars.type],
        description: updated.title,
      })
      setPendingAction(null)
    },
    onError: (err) => {
      showToast({
        tone: 'error',
        title: 'Action failed',
        description: err instanceof ApiError ? err.message : undefined,
      })
    },
  })

  const featureMutation = useMutation({
    mutationFn: (book: AdminProductSummary) =>
      updateAdminProduct(book.id, { featured: !book.featured }),
    onSuccess: async (updated) => {
      await invalidateAllProductCaches()
      showToast({
        tone: 'success',
        title: updated.featured
          ? 'Marked as featured'
          : 'Removed from featured',
        description: updated.title,
      })
    },
    onError: (err) => {
      showToast({
        tone: 'error',
        title: 'Failed to update featured flag',
        description: err instanceof ApiError ? err.message : undefined,
      })
    },
  })

  async function copyPublicLink(slug: string) {
    const url = `${window.location.origin}/books/${slug}`
    try {
      await navigator.clipboard.writeText(url)
      showToast({
        tone: 'success',
        title: 'Product link copied',
        description: url,
      })
    } catch {
      showToast({
        tone: 'info',
        title: 'Copy link manually',
        description: url,
      })
    }
  }

  const data = productsQuery.data
  const items = data?.items ?? []
  const total = data?.total ?? 0
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <AdminLayout
      title="eBooks"
      breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'eBooks' }]}
      actions={
        <Link
          to="/admin/products/new"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-ivory hover:bg-navy/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New eBook</span>
        </Link>
      }
    >
      {/* Filters Toolbar */}
      <div className="mb-6 grid grid-cols-1 gap-3 rounded-xl border border-navy/12 bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="relative flex items-center lg:col-span-2">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search eBooks by title or slug"
            placeholder="Search title or slug…"
            value={q}
            onChange={(event) => {
              setQ(event.target.value)
              setOffset(0)
            }}
            className="min-h-11 w-full rounded-lg border border-navy/20 bg-ivory/60 py-2 pr-3 pl-9 text-sm text-navy"
          />
        </label>

        <select
          aria-label="Filter by category"
          value={categoryId}
          onChange={(event) => {
            setCategoryId(event.target.value)
            setOffset(0)
          }}
          className="min-h-11 rounded-lg border border-navy/20 bg-surface px-3 text-sm text-navy"
        >
          <option value="">All categories</option>
          {(categoriesQuery.data ?? []).map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as ProductStatus | '')
            setOffset(0)
          }}
          className="min-h-11 rounded-lg border border-navy/20 bg-surface px-3 text-sm text-navy"
        >
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>

        <div className="flex gap-2">
          <select
            aria-label="Filter by featured"
            value={featuredFilter}
            onChange={(event) => {
              setFeaturedFilter(event.target.value as '' | 'true' | 'false')
              setOffset(0)
            }}
            className="min-h-11 flex-1 rounded-lg border border-navy/20 bg-surface px-2.5 text-sm text-navy"
          >
            <option value="">All visibility</option>
            <option value="true">Featured</option>
            <option value="false">Standard</option>
          </select>

          <select
            aria-label="Sort products"
            value={`${sortBy}:${sortDir}`}
            onChange={(event) => {
              const [field, dir] = event.target.value.split(':') as [
                typeof sortBy,
                typeof sortDir,
              ]
              setSortBy(field)
              setSortDir(dir)
              setOffset(0)
            }}
            className="min-h-11 flex-1 rounded-lg border border-navy/20 bg-surface px-2.5 text-sm text-navy"
          >
            <option value="updated_at:desc">Recently updated</option>
            <option value="created_at:desc">Newest created</option>
            <option value="title:asc">Title (A–Z)</option>
            <option value="price_minor:asc">Price (Low–High)</option>
            <option value="price_minor:desc">Price (High–Low)</option>
          </select>
        </div>
      </div>

      {/* Product Table / Mobile Cards */}
      {productsQuery.isLoading ? (
        <div className="h-64 animate-pulse rounded-xl border border-navy/10 bg-surface" />
      ) : productsQuery.isError ? (
        <div className="rounded-xl border border-red-200 bg-surface p-6">
          <p className="font-semibold text-navy">Unable to load eBooks.</p>
          <button
            type="button"
            onClick={() => void productsQuery.refetch()}
            className="mt-3 inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-ivory"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy/25 bg-surface p-10 text-center">
          <h2 className="text-xl text-navy">No matching eBooks</h2>
          <p className="mt-2 text-sm text-ink-muted">
            {q || categoryId || status || featuredFilter
              ? 'Try clearing your search or filters.'
              : 'Create your first eBook draft to upload its cover, paid PDF, and chapters.'}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {q || categoryId || status || featuredFilter ? (
              <button
                type="button"
                onClick={() => {
                  setQ('')
                  setCategoryId('')
                  setStatus('')
                  setFeaturedFilter('')
                  setOffset(0)
                }}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-navy/20 px-4 py-2 text-sm font-semibold text-navy"
              >
                Clear filters
              </button>
            ) : (
              <Link
                to="/admin/products/new"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-ivory"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create eBook</span>
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-navy/12 bg-surface lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-navy/10 bg-ivory text-xs font-semibold tracking-wider text-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3.5">eBook</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Updated</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {items.map((book) => {
                  const thumb = resolveAdminAssetUrl(book.cover_url)
                  return (
                    <tr key={book.id} className="hover:bg-ivory/40">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={`${book.title} cover thumbnail`}
                              className="h-14 w-10 shrink-0 rounded border border-navy/15 object-cover"
                            />
                          ) : (
                            <div
                              className="flex h-14 w-10 shrink-0 items-center justify-center rounded border border-gold/40 text-[10px] font-bold text-gold"
                              style={{ backgroundColor: book.cover_color }}
                              aria-hidden="true"
                            >
                              PDF
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Link
                                to={`/admin/products/${book.id}/edit`}
                                className="truncate font-semibold text-navy hover:underline"
                              >
                                {book.title}
                              </Link>
                              {book.featured ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-gold/25 px-2 py-0.5 text-[11px] font-semibold text-navy">
                                  <Star
                                    className="h-3 w-3 fill-gold text-navy"
                                    aria-hidden="true"
                                  />
                                  Featured
                                </span>
                              ) : null}
                            </div>
                            <p className="truncate font-mono text-xs text-ink-muted">
                              /books/{book.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-navy">
                        {book.category_title}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-navy">
                        {formatMinorCurrency(book.price_minor, 'INR')}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={book.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-muted">
                        {new Date(book.updated_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <Link
                            to={`/admin/products/${book.id}/edit`}
                            className="inline-flex min-h-9 items-center gap-1 rounded-md border border-navy/15 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-ivory"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Link>

                          <Link
                            to={`/admin/products/${book.id}/preview`}
                            className="inline-flex min-h-9 items-center gap-1 rounded-md border border-navy/15 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-ivory"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Preview</span>
                          </Link>

                          {book.status === 'draft' ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({ type: 'publish', book })
                              }
                              className="inline-flex min-h-9 cursor-pointer items-center rounded-md bg-navy px-2.5 py-1 text-xs font-semibold text-ivory hover:bg-navy/90"
                            >
                              Publish
                            </button>
                          ) : null}

                          {book.status === 'published' ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingAction({ type: 'unpublish', book })
                                }
                                className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-navy/15 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-ivory"
                              >
                                Unpublish
                              </button>
                              <button
                                type="button"
                                onClick={() => featureMutation.mutate(book)}
                                className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-navy/15 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-ivory"
                              >
                                {book.featured ? 'Unfeature' : 'Feature'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void copyPublicLink(book.slug)}
                                aria-label={`Copy link for ${book.title}`}
                                className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border border-navy/15 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-ivory"
                              >
                                <Copy
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Copy Link</span>
                              </button>
                              <a
                                href={`/books/${book.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Open public page for ${book.title}`}
                                className="inline-flex min-h-9 items-center gap-1 rounded-md border border-navy/15 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-ivory"
                              >
                                <ExternalLink
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </a>
                            </>
                          ) : null}

                          {book.status !== 'archived' ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({ type: 'archive', book })
                              }
                              aria-label={`Archive ${book.title}`}
                              className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border border-navy/15 px-2 py-1 text-xs font-semibold text-ink-muted hover:bg-ivory hover:text-navy"
                            >
                              <Archive
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({ type: 'restore', book })
                              }
                              className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border border-navy/15 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-ivory"
                            >
                              <RotateCcw
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Restore</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="flex flex-col gap-4 lg:hidden">
            {items.map((book) => (
              <div
                key={book.id}
                className="flex flex-col gap-3 rounded-xl border border-navy/12 bg-surface p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      to={`/admin/products/${book.id}/edit`}
                      className="font-display text-base font-bold text-navy hover:underline"
                    >
                      {book.title}
                    </Link>
                    <p className="text-xs text-ink-muted">
                      {book.category_title} ·{' '}
                      {formatMinorCurrency(book.price_minor, 'INR')}
                    </p>
                  </div>
                  <StatusBadge status={book.status} />
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    to={`/admin/products/${book.id}/edit`}
                    className="inline-flex min-h-10 items-center rounded-lg border border-navy/15 px-3 text-xs font-semibold text-navy"
                  >
                    Edit
                  </Link>
                  <Link
                    to={`/admin/products/${book.id}/preview`}
                    className="inline-flex min-h-10 items-center rounded-lg border border-navy/15 px-3 text-xs font-semibold text-navy"
                  >
                    Preview
                  </Link>
                  {book.status === 'draft' ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPendingAction({ type: 'publish', book })
                      }
                      className="inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-navy px-3 text-xs font-semibold text-ivory"
                    >
                      Publish
                    </button>
                  ) : null}
                  {book.status === 'published' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void copyPublicLink(book.slug)}
                        className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-navy/15 px-3 text-xs font-semibold text-navy"
                      >
                        Copy Link
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingAction({ type: 'unpublish', book })
                        }
                        className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-navy/15 px-3 text-xs font-semibold text-navy"
                      >
                        Unpublish
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-ink-muted">
              Showing {offset + 1}–{Math.min(offset + items.length, total)} of{' '}
              {total} eBooks
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={offset === 0}
                onClick={() =>
                  setOffset((prev) => Math.max(0, prev - PAGE_SIZE))
                }
                className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-navy/20 bg-surface px-3.5 text-xs font-semibold text-navy disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-xs font-semibold text-navy">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={offset + PAGE_SIZE >= total}
                onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-navy/20 bg-surface px-3.5 text-xs font-semibold text-navy disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        isOpen={pendingAction !== null}
        title={
          pendingAction?.type === 'publish'
            ? `Publish "${pendingAction.book.title}"?`
            : pendingAction?.type === 'unpublish'
              ? `Unpublish "${pendingAction.book.title}"?`
              : pendingAction?.type === 'archive'
                ? `Archive "${pendingAction.book.title}"?`
                : pendingAction
                  ? `Restore "${pendingAction.book.title}"?`
                  : ''
        }
        description={
          pendingAction?.type === 'publish'
            ? 'This eBook will immediately become visible on the public PrimeEra storefront.'
            : pendingAction?.type === 'unpublish'
              ? 'This eBook will be hidden from the public storefront and moved back to draft status. Existing orders remain intact.'
              : pendingAction?.type === 'archive'
                ? 'This eBook will be hidden from the public storefront and archived while preserving historical purchase records.'
                : 'This archived eBook will be restored to draft status so you can edit or publish it again.'
        }
        confirmLabel={
          pendingAction?.type === 'publish'
            ? 'Publish eBook'
            : pendingAction?.type === 'unpublish'
              ? 'Unpublish'
              : pendingAction?.type === 'archive'
                ? 'Archive'
                : 'Restore to Draft'
        }
        tone={pendingAction?.type === 'archive' ? 'danger' : 'primary'}
        isPending={actionMutation.isPending}
        onClose={() => setPendingAction(null)}
        onConfirm={() => {
          if (pendingAction) {
            actionMutation.mutate(pendingAction)
          }
        }}
      />
    </AdminLayout>
  )
}
