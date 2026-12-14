import { Link, Routes, Route } from 'react-router'
import { Home } from '../features/home/Home'
import { Wordmark } from '../shared/ui/Wordmark'
export function App() {
  return (
    <main className="min-h-svh flex flex-col items-center justify-center gap-8 px-gutter py-16 text-center">
      <Wordmark />
      <div aria-hidden="true" className="h-0.5 w-16 bg-gold" />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="*"
          element={
            <>
              <h1 className="text-4xl">Page not found</h1>
              <Link to="/" className="underline underline-offset-4">
                Return home
              </Link>
            </>
          }
        />
      </Routes>
    </main>
  )
}
