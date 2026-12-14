import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { describe, expect, it } from 'vitest'
import { Modal } from './Modal'

function ModalHarness() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <button type="button" onClick={() => setIsOpen(true)}>
          Open dialog
        </button>
        <Modal
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          titleId="test-modal-title"
          descriptionId="test-modal-desc"
        >
          <div>
            <h2 id="test-modal-title">Sample Dialog</h2>
            <p id="test-modal-desc">Dialog description</p>
            <button type="button" onClick={() => setIsOpen(false)}>
              Close inside
            </button>
          </div>
        </Modal>
      </MotionConfig>
    </LazyMotion>
  )
}

describe('Modal', () => {
  it('manages open state, initial focus, body scroll lock, Escape dismissal, and focus restoration', async () => {
    const user = userEvent.setup()
    render(<ModalHarness />)

    const trigger = screen.getByRole('button', { name: 'Open dialog' })
    await user.click(trigger)

    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAttribute('aria-labelledby', 'test-modal-title')
    expect(dialog).toHaveAttribute('aria-describedby', 'test-modal-desc')
    expect(document.body.style.overflow).toBe('hidden')

    const closeBtn = screen.getByRole('button', { name: 'Close inside' })
    await waitFor(() => expect(closeBtn).toHaveFocus())

    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(document.body.style.overflow).toBe('')
    await waitFor(() => expect(trigger).toHaveFocus())
  })
})
