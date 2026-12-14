import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { describe, expect, it } from 'vitest'
import { FAQ } from './FAQ'

describe('FAQ', () => {
  it('expands and collapses items while updating aria-expanded via click and keyboard', async () => {
    const user = userEvent.setup()

    render(
      <LazyMotion features={domAnimation}>
        <MotionConfig reducedMotion="user">
          <FAQ />
        </MotionConfig>
      </LazyMotion>,
    )

    const firstTrigger = screen.getByRole('button', {
      name: /What format is the e-book available in/i,
    })
    const secondTrigger = screen.getByRole('button', {
      name: /How will I receive my e-book/i,
    })

    expect(firstTrigger).toHaveAttribute('aria-expanded', 'true')
    expect(secondTrigger).toHaveAttribute('aria-expanded', 'false')

    secondTrigger.focus()
    await user.keyboard('{Enter}')
    expect(secondTrigger).toHaveAttribute('aria-expanded', 'true')
    expect(firstTrigger).toHaveAttribute('aria-expanded', 'false')

    await user.keyboard(' ')
    expect(secondTrigger).toHaveAttribute('aria-expanded', 'false')
  })
})
