import { site } from '../../config/site'
export function Home() {
  return (
    <>
      <h1 className="text-balance text-5xl sm:text-7xl leading-[1.1] max-w-[12ch]">
        {site.tagline}
      </h1>
      <p className="text-lg">Our first e-book is coming soon.</p>
    </>
  )
}
