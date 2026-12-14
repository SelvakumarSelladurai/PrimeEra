import { MotionConfig } from 'motion/react'
import { Link, Route, Routes } from 'react-router'
import { LandingPage } from '../features/landing/LandingPage'
import { Wordmark } from '../shared/ui/Wordmark'

function NotFoundPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 px-gutter py-16 text-center">
      <Wordmark />
      <div aria-hidden="true" className="h-0.5 w-16 bg-gold" />
      <div className="flex flex-col items-center gap-4">
        <h1 className="text-4xl text-navy">Page not found</h1>
        <p className="max-w-md text-sm leading-relaxed text-muted">
          The page you requested could not be found. Return to the PrimeEra
          landing page.
        </p>
        <Link
          to="/"
          className="font-medium text-navy underline underline-offset-4 hover:text-navy/75"
        >
          Return home
        </Link>
      </div>
    </main>
  )
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </MotionConfig>
  )
}
