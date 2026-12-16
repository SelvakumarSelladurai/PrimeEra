import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  RefreshCw,
} from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ApiError } from '../../shared/api/http'
import { Wordmark } from '../../shared/ui/Wordmark'
import {
  fetchDownloadMetadata,
  resolveDownloadFileUrl,
} from './api/checkoutApi'

export function DownloadPage() {
  const { token = '' } = useParams()

  const query = useQuery({
    queryKey: ['download-meta', token],
    queryFn: () => fetchDownloadMetadata(token),
    enabled: Boolean(token),
    retry: false,
  })

  const errorMessage =
    query.error instanceof ApiError
      ? query.error.message
      : 'Unable to verify this download link.'

  return (
    <div className="flex min-h-svh flex-col bg-ivory px-4 py-10 text-navy sm:px-6">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between">
        <Link to="/" className="rounded-md" aria-label="PrimeEra home">
          <Wordmark tone="light" size="md" />
        </Link>
        <Link
          to="/books"
          className="inline-flex min-h-11 items-center rounded-lg border border-navy/20 px-4 py-2 text-sm font-semibold text-navy hover:bg-surface"
        >
          Browse Books
        </Link>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center py-12 outline-none"
      >
        {query.isLoading ? (
          <div className="w-full animate-pulse rounded-2xl border border-navy/12 bg-surface p-8">
            <div className="h-5 w-36 rounded bg-navy/10" />
            <div className="mt-4 h-8 w-3/4 rounded bg-navy/10" />
            <div className="mt-3 h-4 w-2/3 rounded bg-navy/10" />
            <div className="mt-8 h-12 w-full rounded-lg bg-navy/10" />
          </div>
        ) : query.isError || !query.data ? (
          <div className="w-full rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
            <AlertCircle
              className="mx-auto h-10 w-10 text-red-700"
              aria-hidden="true"
            />
            <h1 className="mt-4 text-2xl text-navy">Download Unavailable</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {errorMessage}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void query.refetch()}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-navy/25 px-4 py-2.5 text-sm font-semibold text-navy hover:bg-ivory"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Retry</span>
              </button>
              <Link
                to="/resend-download"
                className="inline-flex min-h-11 items-center rounded-lg border border-navy/25 px-4 py-2.5 text-sm font-semibold text-navy hover:bg-ivory"
              >
                Resend Link by Email
              </Link>
              <Link
                to="/books"
                className="inline-flex min-h-11 items-center rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-ivory hover:bg-navy/90"
              >
                Return to Storefront
              </Link>
            </div>
          </div>
        ) : (
          <div className="w-full rounded-2xl border border-navy/12 bg-surface p-7 shadow-[0_24px_60px_-32px_rgba(16,27,45,0.22)] sm:p-9">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Verified Purchase</span>
            </div>

            <h1 className="mt-4 text-2xl text-navy sm:text-3xl">
              {query.data.product_title}
            </h1>
            {query.data.product_subtitle ? (
              <p className="mt-1 text-sm text-ink-muted">
                {query.data.product_subtitle}
              </p>
            ) : null}

            <dl className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-navy/10 bg-ivory p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                  Reader
                </dt>
                <dd className="mt-0.5 font-medium text-navy">
                  {query.data.buyer_name}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                  Edition
                </dt>
                <dd className="mt-0.5 font-medium text-navy">
                  {query.data.edition} · {query.data.format}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                  Remaining Downloads
                </dt>
                <dd className="mt-0.5 font-medium text-navy">
                  {query.data.remaining_downloads} of {query.data.max_downloads}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                  Expires
                </dt>
                <dd className="mt-0.5 font-medium text-navy">
                  {new Date(query.data.expires_at).toLocaleDateString('en-IN', {
                    dateStyle: 'medium',
                  })}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-col gap-3">
              {query.data.remaining_downloads > 0 ? (
                <a
                  href={resolveDownloadFileUrl(query.data.download_file_url)}
                  onClick={() => {
                    window.setTimeout(() => {
                      void query.refetch()
                    }, 1200)
                  }}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-navy px-6 py-3 font-display text-sm font-semibold text-ivory transition-colors hover:bg-navy/90"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download {query.data.format} eBook</span>
                </a>
              ) : (
                <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                  This download link has reached its maximum download limit.
                  Contact PrimeEra support to request a fresh link.
                </p>
              )}

              <Link
                to={`/books/${query.data.product_slug}`}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-navy/20 px-5 py-2.5 text-sm font-semibold text-navy hover:bg-ivory"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>View Book Page</span>
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
