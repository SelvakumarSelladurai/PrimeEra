import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy, KeyRound, Mail, Receipt, Search } from 'lucide-react'
import { Link } from 'react-router'
import { ApiError } from '../../../shared/api/http'
import { formatMinorCurrency } from '../../../shared/utils/currency'
import type {
  AdminOrderStatus,
  ReissueDownloadResponse,
} from '../../../types/admin'
import {
  fetchAdminOrders,
  reissueOrderDownload,
  resendOrderEmail,
} from '../api/adminApi'
import { useToast } from '../components/useToast'
import { AdminLayout } from '../layouts/AdminLayout'

const ORDER_STATUS_STYLES: Record<AdminOrderStatus, string> = {
  paid: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  pending: 'border-amber-300 bg-amber-50 text-amber-900',
  failed: 'border-red-300 bg-red-50 text-red-900',
  refunded: 'border-slate-300 bg-slate-100 text-slate-800',
  cancelled: 'border-slate-300 bg-slate-100 text-slate-800',
}

const EMAIL_STATUS_STYLES: Record<'sent' | 'pending' | 'failed', string> = {
  sent: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  pending: 'border-amber-300 bg-amber-50 text-amber-900',
  failed: 'border-red-300 bg-red-50 text-red-900',
}

export function AdminOrdersPage() {
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<AdminOrderStatus | ''>('')
  const [reissued, setReissued] = useState<ReissueDownloadResponse | null>(null)

  const ordersQuery = useQuery({
    queryKey: ['admin-orders', search, statusFilter],
    queryFn: () =>
      fetchAdminOrders({
        q: search.trim() || undefined,
        status: statusFilter || undefined,
        limit: 50,
      }),
  })

  const reissueMutation = useMutation({
    mutationFn: (orderId: string) => reissueOrderDownload(orderId),
    onSuccess: async (result) => {
      setReissued(result)
      await queryClient.invalidateQueries({ queryKey: ['admin-orders'] })
      const fullUrl = `${window.location.origin}${result.download_page_url}`
      try {
        await navigator.clipboard?.writeText(fullUrl)
        showToast({
          tone: 'success',
          title: 'Fresh download link generated & copied',
        })
      } catch {
        showToast({
          tone: 'success',
          title: 'Fresh download link generated',
        })
      }
    },
    onError: (err) => {
      showToast({
        tone: 'error',
        title:
          err instanceof ApiError
            ? err.message
            : 'Unable to reissue download link',
      })
    },
  })

  const resendEmailMutation = useMutation({
    mutationFn: (orderId: string) => resendOrderEmail(orderId),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['admin-orders'] })
      if (result.status === 'sent') {
        showToast({
          tone: 'success',
          title: 'Receipt & download email sent',
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Email delivery failed and queued for retry',
        })
      }
    },
    onError: (err) => {
      showToast({
        tone: 'error',
        title:
          err instanceof ApiError
            ? err.message
            : 'Unable to resend receipt email',
      })
    },
  })

  const items = ordersQuery.data?.items ?? []

  return (
    <AdminLayout
      title="Orders"
      breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Orders' }]}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 rounded-xl border border-navy/12 bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by buyer email, name, book, or order ref..."
              aria-label="Search orders"
              className="min-h-11 w-full rounded-lg border border-navy/20 bg-ivory pr-3 pl-9 text-sm text-navy outline-none focus:border-navy"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-navy">
            <span className="font-semibold">Status</span>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as AdminOrderStatus | '')
              }
              className="min-h-11 rounded-lg border border-navy/20 bg-ivory px-3 py-2 text-sm text-navy"
            >
              <option value="">All statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
        </div>

        {reissued ? (
          <div
            role="status"
            className="flex flex-col gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-semibold">
                Fresh download link ready (previous link revoked)
              </p>
              <p className="mt-0.5 font-mono text-xs break-all">
                {`${window.location.origin}${reissued.download_page_url}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const fullUrl = `${window.location.origin}${reissued.download_page_url}`
                void navigator.clipboard?.writeText(fullUrl)
                showToast({ tone: 'info', title: 'Download link copied' })
              }}
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-emerald-700/30 bg-surface px-3.5 py-2 text-xs font-semibold text-emerald-950 hover:bg-ivory"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy Link</span>
            </button>
          </div>
        ) : null}

        {ordersQuery.isLoading ? (
          <div className="h-56 animate-pulse rounded-xl border border-navy/10 bg-surface" />
        ) : ordersQuery.isError ? (
          <div className="rounded-xl border border-red-200 bg-surface p-6">
            <p className="font-semibold text-navy">Unable to load orders.</p>
            <button
              type="button"
              onClick={() => void ordersQuery.refetch()}
              className="mt-3 inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-ivory"
            >
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-navy/25 bg-surface p-10 text-center">
            <Receipt
              className="mx-auto h-8 w-8 text-ink-muted"
              aria-hidden="true"
            />
            <p className="mt-3 font-semibold text-navy">No orders found</p>
            <p className="mt-1 text-sm text-ink-muted">
              Guest purchases and Razorpay transactions will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-navy/12 bg-surface">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-navy/10 bg-ivory text-xs font-semibold tracking-wider text-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3.5">Buyer</th>
                  <th className="px-4 py-3.5">eBook</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Downloads</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {items.map((order) => (
                  <tr key={order.id} className="hover:bg-ivory/60">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-navy">
                        {order.full_name}
                      </p>
                      <p className="text-xs text-ink-muted">{order.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/admin/products/${order.product_id}/edit`}
                        className="font-medium text-navy underline-offset-2 hover:underline"
                      >
                        {order.product_title}
                      </Link>
                      {order.gateway_order_id ? (
                        <p className="font-mono text-xs text-ink-muted">
                          {order.gateway_order_id}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-navy">
                      {formatMinorCurrency(
                        order.amount_minor,
                        order.currency === 'USD' ? 'USD' : 'INR',
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${ORDER_STATUS_STYLES[order.status]}`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {order.latest_email_status ? (
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${EMAIL_STATUS_STYLES[order.latest_email_status]}`}
                        >
                          {order.latest_email_status}
                          {order.latest_email_attempts &&
                          order.latest_email_attempts > 1
                            ? ` (${order.latest_email_attempts})`
                            : ''}
                        </span>
                      ) : (
                        <span className="text-xs text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted">
                      {order.downloads_used}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted">
                      {new Date(order.created_at).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {order.status === 'paid' ? (
                        <div className="inline-flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            disabled={resendEmailMutation.isPending}
                            onClick={() => resendEmailMutation.mutate(order.id)}
                            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-navy/20 px-3 py-1.5 text-xs font-semibold text-navy hover:bg-ivory disabled:opacity-60"
                          >
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Resend Email</span>
                          </button>
                          <button
                            type="button"
                            disabled={reissueMutation.isPending}
                            onClick={() => reissueMutation.mutate(order.id)}
                            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-navy/20 px-3 py-1.5 text-xs font-semibold text-navy hover:bg-ivory disabled:opacity-60"
                          >
                            <KeyRound
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Reissue Link</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-ink-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
