import { Link, useSearchParams } from 'react-router'
import { ArrowUpRight, Search } from 'lucide-react'
import { categories, products } from '../../config/product'
import { site } from '../../config/site'
import type { Category, Product } from '../../types/product'
import { Container } from '../../shared/ui/Container'
import { Wordmark } from '../../shared/ui/Wordmark'
import { formatMoney } from '../../shared/utils/currency'
import { BookMockup } from '../landing/components/BookMockup'
import { Benefits } from '../landing/components/Benefits'
import { FAQ } from '../landing/components/FAQ'
import { Footer } from '../landing/components/Footer'

function BookCard({ book }: { book: Product }) {
  return (
    <Link to={'/books/' + book.slug} className="group block">
      <div
        className="grid place-items-center py-10"
        style={{ backgroundColor: book.coverColor + '0d' }}
      >
        <div className="motion-safe:transition-transform motion-safe:group-hover:-translate-y-1">
          <BookMockup product={book} size="preview" />
        </div>
      </div>
      <p className="mt-6 text-xs tracking-widest uppercase text-ink-muted">
        {book.category.name}
      </p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl group-hover:underline underline-offset-4">
          {book.title}
        </h3>
        <span className="font-semibold">{formatMoney(book.price)}</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        {book.subtitle}
      </p>
    </Link>
  )
}

function Collection({ category }: { category?: Category }) {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const term = query.trim().toLowerCase()
  const books = products.filter(
    (book) =>
      (!category || category.slug === book.category.slug) &&
      [book.title, book.category.name, book.subtitle, book.description].some(
        (value) => value.toLowerCase().includes(term),
      ),
  )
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
          <label className="flex min-h-12 w-full sm:w-80 gap-3 items-center border-b border-navy/40 focus-within:border-navy">
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              className="min-w-0 grow focus-visible:outline-none placeholder:text-ink-muted"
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
        <nav aria-label="Categories" className="flex flex-wrap gap-2 my-6">
          {[{ slug: '', name: 'All books' }, ...categories].map((item) => (
            <Link
              key={item.slug}
              to={(item.slug ? '/category/' + item.slug : '/books') + suffix}
              aria-current={
                item.slug === (category?.slug ?? '') ? 'page' : undefined
              }
              className="inline-flex items-center min-h-11 rounded-full px-4 text-sm font-medium border border-navy/25 hover:border-navy aria-[current=page]:bg-navy aria-[current=page]:text-white"
            >
              {item.name}
            </Link>
          ))}
        </nav>
        <p className="mb-6 text-sm text-ink-muted" role="status">
          {books.length === 0
            ? 'No matching books'
            : books.length === 1
              ? '1 book'
              : books.length + ' books'}{' '}
          · Preview catalog. Titles and prices are placeholders. Sales are
          closed.
        </p>
        {books.length ? (
          <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => (
              <BookCard book={book} key={book.id} />
            ))}
          </div>
        ) : (
          <Link
            to="/books"
            className="inline-flex min-h-11 items-center underline"
          >
            Clear search and filters
          </Link>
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
  const featured = products.find((book) => book.featured)
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only">
        Skip to main content
      </a>
      <header className="border-b border-navy/10 bg-ivory sticky top-0 z-30">
        <Container className="flex min-h-18 items-center justify-between gap-2">
          <Link to="/" className="inline-flex items-center min-h-11">
            <Wordmark size="sm" />
          </Link>
          <nav className="flex gap-4 sm:gap-8 text-sm font-medium">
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
      <main id="main-content" tabIndex={-1}>
        {home && featured ? (
          <section className="border-b border-navy/10 bg-[#f1ede4] overflow-hidden">
            <Container className="grid items-center gap-10 py-12 sm:py-16 md:grid-cols-[1.2fr_1fr]">
              <div>
                <p className="mb-6 text-xs font-semibold tracking-[0.22em] uppercase">
                  PrimeEra · Digital books
                </p>
                <h1 className="text-[clamp(2.6rem,6vw,5rem)] leading-[1.05] max-w-[12ch]">
                  {site.tagline}
                </h1>
                <p className="text-ink-muted max-w-md mt-6 leading-relaxed sm:text-lg">
                  Explore everyday habits, a calmer mind and a more intentional
                  home. Read a free sample of each book.
                </p>
                <a
                  href="#collection"
                  className="mt-7 inline-flex items-center gap-4 bg-navy text-ivory px-6 py-4 rounded-lg font-semibold hover:bg-navy/90"
                >
                  Browse books <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              </div>
              <Link
                to={'/books/' + featured.slug}
                className="relative grid justify-items-center gap-7 group"
              >
                <div
                  className="absolute top-1/2 -translate-y-[56%] w-[90%] max-w-[26rem] aspect-square rounded-full border border-gold bg-gold/20 ring-1 ring-offset-[20px] ring-offset-transparent ring-gold/60"
                  aria-hidden="true"
                />
                <div className="rotate-3 motion-safe:transition-transform group-hover:rotate-0">
                  <BookMockup product={featured} />
                </div>
                <span className="relative text-sm font-semibold group-hover:underline">
                  Featured · {featured.title} ↗
                </span>
              </Link>
            </Container>
          </section>
        ) : (
          <Container>
            <h1 className="pt-12 text-5xl">{category?.name ?? 'All books'}</h1>
          </Container>
        )}
        <Collection category={category} />
        {home && <Benefits />}
        <FAQ />
      </main>
      <Footer storefront />
    </>
  )
}
