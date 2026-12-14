import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { describe, expect, it } from 'vitest'
import { BookPreviewModal } from './BookPreviewModal'

function PreviewHarness() {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <button type="button" onClick={() => setIsOpen(true)}>
          Preview eBook
        </button>
        <BookPreviewModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
      </MotionConfig>
    </LazyMotion>
  )
}

describe('BookPreviewModal', () => {
  it('opens on page 1, navigates forward and backward across boundaries, announces page status, and closes', async () => {
    const user = userEvent.setup()
    render(<PreviewHarness />)

    const openBtn = screen.getByRole('button', { name: 'Preview eBook' })
    await user.click(openBtn)

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Page 1 of 5')

    const prevBtn = screen.getByRole('button', { name: /Previous/i })
    const nextBtn = screen.getByRole('button', { name: /Next/i })
    expect(prevBtn).toBeDisabled()
    expect(nextBtn).toBeEnabled()

    await user.click(nextBtn)
    expect(status).toHaveTextContent('Page 2 of 5')
    expect(prevBtn).toBeEnabled()

    await user.click(nextBtn)
    await user.click(nextBtn)
    await user.click(nextBtn)
    expect(status).toHaveTextContent('Page 5 of 5')
    expect(nextBtn).toBeDisabled()

    await user.click(prevBtn)
    expect(status).toHaveTextContent('Page 4 of 5')

    await user.click(
      screen.getByRole('button', { name: 'Close e-book preview' }),
    )
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    await waitFor(() => expect(openBtn).toHaveFocus())
  })
})
