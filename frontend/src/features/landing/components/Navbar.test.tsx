import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { Navbar } from './Navbar'

describe('Navbar', () => {
  it('renders navigation links and toggles accessible mobile drawer with Escape focus restoration', async () => {
    const user = userEvent.setup()
    const onMenuOpenChange = vi.fn()

    render(
      <MemoryRouter>
        <LazyMotion features={domAnimation}>
          <MotionConfig reducedMotion="user">
            <Navbar
              onPurchaseClick={vi.fn()}
              onMenuOpenChange={onMenuOpenChange}
            />
          </MotionConfig>
        </LazyMotion>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('navigation', { name: 'Primary navigation' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'E-book Overview' }),
    ).toHaveAttribute('href', '#overview')

    const toggle = screen.getByRole('button', { name: 'Open navigation menu' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await user.click(toggle)

    expect(onMenuOpenChange).toHaveBeenLastCalledWith(true)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('navigation', { name: 'Mobile navigation' }),
    ).toBeInTheDocument()

    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(
        screen.queryByRole('navigation', { name: 'Mobile navigation' }),
      ).not.toBeInTheDocument()
    })
    expect(onMenuOpenChange).toHaveBeenLastCalledWith(false)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveFocus()
  })
})
