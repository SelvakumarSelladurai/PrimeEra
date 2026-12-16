import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, BookOpen, RefreshCw, Search } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { site } from '../../config/site'
import { Container } from '../../shared/ui/Container'
import { Wordmark } from '../../shared/ui/Wordmark'
import { formatMoney } from '../../shared/utils/currency'
import type { Category, Product } from '../../types/product'
import { Benefits } from '../landing/components/Benefits'
import { BookMockup } from '../landing/components/BookMockup'
import { FAQ } from '../landing/components/FAQ'
import { Footer } from '../landing/components/Footer'
import { fetchPublicCategories, fetchPublicProducts } from './api/catalog'

function BookCard({ book }: { book: Product }) {
  return (
    <Link to={'/books/' + book.slug} className="group block">
      <div
        className="grid place-items-center rounded-xl py-10"
        style={{ backgroundColor: book.coverColor + '0d' }}
      >
        <div className="motion-safe:transition-transform motion-safe:group-hover:-translate-y-1">
          <BookMockup product={book} size="preview" />
        </div>
      </div>
      <p className="mt-6 text-xs font-semibold tracking-widest text-ink-muted uppercase">
        {book.category.name}
      </p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl underline-offset-4 group-hover:underline">
          {book.title}
        </h3>
        <span className="font-semibold">{formatMoney(book.price)}</span>
      </div>
      {book.subtitle ? (
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {book.subtitle}
        </p>
      ) : null}
    </Link>
  )
}

function Collection({
  category,
  categories,
}: {
  category?: Category
  categories: readonly Category[]
}) {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const trimmedQuery = query.trim()

  const productsQuery = useQuery({
    queryKey: [
      'public-products',
      { category: category?.slug ?? '', q: trimmedQuery },
    ],
    queryFn: () =>
      fetchPublicProducts({
        category: category?.slug,
        q: trimmedQuery || undefined,
      }),
  })

  const books = productsQuery.data ?? []
  const suffix = query ? '?' + new URLSearchParams({ q: query }) : ''

  return (
    <section
      id="collection"
      className="py-12 sm:py-16"
      aria-labelledby="collection-heading"
    >
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-5">
          <h2 className="text-3xl sm:text-4xl" id="collection-heading">
            Explore the collection
          </h2>
          <label className="flex min-h-12 w-full items-center gap-3 border-b border-navy/40 focus-within:border-navy sm:w-80">
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              className="min-w-0 grow placeholder:text-ink-muted focus-visible:outline-none"
              aria-label="Search books"
              placeholder="Search books or topics"
              value={query}
              onChange={(event) =>
                setParams(event.target.value ? { q: event.target.value } : {}, {
                  replace: true,
                  preventScrollReset: true,
                })
              }
            />
          </label>
        </div>

        <nav aria-label="Categories" className="my-6 flex flex-wrap gap-2">
          {[{ slug: '', name: 'All books' }, ...categories].map((item) => (
            <Link
              key={item.slug}
              to={(item.slug ? '/category/' + item.slug : '/books') + suffix}
              aria-current={
                item.slug === (category?.slug ?? '') ? 'page' : undefined
              }
              className="inline-flex min-h-11 items-center rounded-full border border-navy/25 px-4 text-sm font-medium hover:border-navy aria-[current=page]:bg-navy aria-[current=page]:text-white"
            >
              {item.name}
            </Link>
          ))}
        </nav>

        {productsQuery.isLoading ? (
          <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="h-96 animate-pulse rounded-xl border border-navy/10 bg-surface"
              />
            ))}
          </div>
        ) : productsQuery.isError ? (
          <div className="flex flex-col items-start gap-4 rounded-xl border border-navy/15 bg-surface p-6">
            <p className="text-base font-semibold text-navy">
              Unable to load books right now.
            </p>
            <p className="text-sm text-ink-muted">
              Please check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => void productsQuery.refetch()}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-ivory hover:bg-navy/90"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : books.length > 0 ? (
          <>
            <p className="mb-6 text-sm text-ink-muted" role="status">
              {books.length === 1 ? '1 book' : `${books.length} books`}{' '}
              available in this edition catalog.
            </p>
            <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {books.map((book) => (
                <BookCard book={book} key={book.id} />
              ))}
            </div>
          </>
        ) : trimmedQuery || category ? (
          <div className="flex flex-col items-start gap-3 rounded-xl border border-navy/12 bg-surface p-6">
            <p className="text-sm text-ink-muted" role="status">
              No matching books found.
            </p>
            <Link
              to="/books"
              className="inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4"
            >
              Clear search and filters
            </Link>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-4 rounded-2xl border border-navy/12 bg-surface p-8 sm:p-10">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-gold/40 bg-ivory text-navy">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-2xl text-navy">
              New PrimeEra editions are coming soon.
            </h3>
            <p className="max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
              Our editorial catalog is currently being prepared for release.
              Published digital books will appear here as soon as they go live.
            </p>
          </div>
        )}
      </Container>
    </section>
  )
}

export function Storefront({
  home = false,
  category,
}: {
  home?: boolean
  category?: Category
}) {
  const categoriesQuery = useQuery({
    queryKey: ['public-categories'],
    queryFn: fetchPublicCategories,
  })

  const homeCatalogQuery = useQuery({
    queryKey: ['public-products', { category: '', q: '' }],
    queryFn: () => fetchPublicProducts(),
    enabled: home,
  })

  const categories = categoriesQuery.data ?? []
  const allHomeBooks = homeCatalogQuery.data ?? []
  const featured =
    allHomeBooks.find((book) => book.featured) ?? allHomeBooks[0] ?? null

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-ivory focus:shadow-lg"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-30 border-b border-navy/10 bg-ivory">
        <Container className="flex min-h-18 items-center justify-between gap-2">
          <Link to="/" className="inline-flex min-h-11 items-center">
            <Wordmark size="sm" />
          </Link>
          <nav
            aria-label="Storefront navigation"
            className="flex gap-4 text-sm font-medium sm:gap-8"
          >
            <Link
              className="inline-flex min-h-11 items-center hover:underline"
              to="/books"
            >
              Books
            </Link>
            <a
              className="inline-flex min-h-11 items-center hover:underline"
              href="#faq"
            >
              FAQ
            </a>
          </nav>
        </Container>
      </header>
      <main id="main-content" tabIndex={-1} className="outline-none">
        {home ? (
          <section className="overflow-hidden border-b border-navy/10 bg-[#f1ede4]">
            <Container className="grid items-center gap-10 py-12 sm:py-16 md:grid-cols-[1.2fr_1fr]">
              <div>
                <p className="mb-6 text-xs font-semibold tracking-[0.22em] uppercase">
                  PrimeEra · Digital books
                </p>
                <h1 className="max-w-[12ch] text-[clamp(2.6rem,6vw,5rem)] leading-[1.05]">
                  {site.tagline}
                </h1>
                <p className="mt-6 max-w-md leading-relaxed text-ink-muted sm:text-lg">
                  Explore practical digital guides for everyday habits, a calmer
                  mind, and intentional living.
                </p>
                <a
                  href="#collection"
                  className="mt-7 inline-flex min-h-12 items-center gap-4 rounded-lg bg-navy px-6 py-4 font-semibold text-ivory hover:bg-navy/90"
                >
                  Browse books <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              </div>

              {featured ? (
                <Link
                  to={'/books/' + featured.slug}
                  className="group relative grid justify-items-center gap-7"
                >
                  <div
                    className="absolute top-1/2 aspect-square w-[90%] max-w-[26rem] -translate-y-[56%] rounded-full border border-gold bg-gold/20 ring-1 ring-gold/60 ring-offset-[20px] ring-offset-transparent"
                    aria-hidden="true"
                  />
                  <div className="rotate-3 motion-safe:transition-transform group-hover:rotate-0">
                    <BookMockup product={featured} />
                  </div>
                  <span className="relative text-sm font-semibold group-hover:underline">
                    Featured · {featured.title} ↗
                  </span>
                </Link>
              ) : (
                <div className="relative flex flex-col items-center justify-center rounded-2xl border border-gold/45 bg-navy p-8 text-center text-ivory shadow-xl">
                  <p className="font-display text-xs font-semibold tracking-[0.22em] text-gold uppercase">
                    PrimeEra Publishing
                  </p>
                  <p className="mt-3 font-display text-2xl font-bold">
                    First Editions Coming Soon
                  </p>
                  <p className="mt-2 max-w-xs text-sm text-ivory/80">
                    New digital books are being curated for launch.
                  </p>
                </div>
              )}
            </Container>
          </section>
        ) : (
          <Container>
            <h1 className="pt-12 text-5xl">{category?.name ?? 'All books'}</h1>
          </Container>
        )}

        <Collection category={category} categories={categories} />
        {home && <Benefits />}
        <FAQ />
      </main>
      <Footer storefront />
    </>
  )
}
