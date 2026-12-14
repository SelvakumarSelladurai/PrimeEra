import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Testimonial } from '../../../types/product'
import { Testimonials } from './Testimonials'

const TEST_FIXTURES: readonly Testimonial[] = [
  {
    id: 'fixture-1',
    quote: 'Clear, structured, and immediately practical.',
    authorName: 'Test Reader',
    authorRole: 'Test Fixture',
  },
]

describe('Testimonials', () => {
  it('returns null when no genuine testimonials exist', () => {
    const { container } = render(<Testimonials />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders supplied test fixtures correctly', () => {
    render(<Testimonials items={TEST_FIXTURES} />)
    expect(
      screen.getByRole('heading', { name: 'Notes from readers.' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Test Reader/)).toBeInTheDocument()
  })
})
