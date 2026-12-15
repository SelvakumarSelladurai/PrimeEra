import { useLayoutEffect } from 'react'
import { useLocation, useParams, useNavigationType } from 'react-router'
import { Storefront } from '../features/storefront/Storefront'
import { categories, getProductBySlug } from '../config/product'
import { seo } from '../config/seo'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { Link, Route, Routes } from 'react-router'
import { LandingPage } from '../features/landing/LandingPage'
import { Wordmark } from '../shared/ui/Wordmark'

function NotFoundPage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-svh flex-col items-center justify-center gap-8 px-gutter py-16 text-center outline-none"
    >
      <Wordmark />
      <div aria-hidden="true" className="h-0.5 w-16 bg-gold" />
      <div className="flex flex-col items-center gap-4">
        <h1 className="text-4xl text-navy">Page not found</h1>
        <p className="max-w-md text-sm leading-relaxed text-ink-muted">
          The page you requested could not be found. Return to the PrimeEra
          landing page.
        </p>
        <Link
          to="/"
          className="inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4 hover:text-navy/80"
        >
          Return home
        </Link>
      </div>
    </main>
  )
}

function BookRoute() {
  const { slug } = useParams()
  const book = getProductBySlug(slug ?? '')
  return book ? <LandingPage key={book.id} product={book} /> : <NotFoundPage />
}
function CategoryRoute() {
  const { slug } = useParams()
  const category = categories.find((item) => item.slug === slug)
  return category ? <Storefront category={category} /> : <NotFoundPage />
}
export function App() {
  const { pathname } = useLocation()
  const navigation = useNavigationType()
  useLayoutEffect(() => {
    const main = document.querySelector('main')
    document.title =
      pathname === '/'
        ? seo.title
        : main?.querySelector('h1')?.textContent + ' | PrimeEra'
    if (navigation === 'PUSH') {
      window.scrollTo({ top: 0, behavior: 'instant' })
      main?.focus({ preventScroll: true })
    }
  }, [pathname, navigation])

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <Routes>
          <Route path="/" element={<Storefront home />} />
          <Route path="/books" element={<Storefront />} />
          <Route path="/books/:slug" element={<BookRoute />} />
          <Route path="/category/:slug" element={<CategoryRoute />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MotionConfig>
    </LazyMotion>
  )
}
