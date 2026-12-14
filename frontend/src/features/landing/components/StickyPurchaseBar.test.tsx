import { act, render, screen, waitFor } from '@testing-library/react'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StickyPurchaseBar } from './StickyPurchaseBar'

describe('StickyPurchaseBar', () => {
  let observerCallback: IntersectionObserverCallback | null = null

  beforeEach(() => {
    observerCallback = null

    class FakeIntersectionObserver implements IntersectionObserver {
      readonly root = null
      readonly rootMargin = '0px'
      readonly scrollMargin = '0px'
      readonly thresholds = [0.05]

      constructor(cb: IntersectionObserverCallback) {
        observerCallback = cb
      }

      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
      takeRecords = vi.fn(() => [])
    }

    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function stubViewport(isMobile: boolean) {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: query === '(max-width: 767px)' ? isMobile : false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    )
  }

  function makeEntry(
    target: Element,
    isIntersecting: boolean,
    top: number,
  ): IntersectionObserverEntry {
    const rect = new DOMRect(0, top, 100, 44)
    return {
      target,
      isIntersecting,
      intersectionRatio: isIntersecting ? 1 : 0,
      boundingClientRect: rect,
      intersectionRect: isIntersecting ? rect : new DOMRect(),
      rootBounds: null,
      time: 0,
    }
  }

  it('hides initially, reveals after hero CTA scrolls past, and hides on desktop, competing CTAs, or suspended state', async () => {
    stubViewport(true)

    const heroEl = document.createElement('div')
    const pricingEl = document.createElement('div')
    const finalEl = document.createElement('div')
    const footerEl = document.createElement('footer')

    const { rerender } = render(
      <LazyMotion features={domAnimation}>
        <MotionConfig reducedMotion="user">
          <StickyPurchaseBar
            heroTriggerRef={{ current: heroEl }}
            pricingTriggerRef={{ current: pricingEl }}
            finalTriggerRef={{ current: finalEl }}
            footerRef={{ current: footerEl }}
            isSuspended={false}
            onPurchaseClick={vi.fn()}
          />
        </MotionConfig>
      </LazyMotion>,
    )

    expect(
      screen.queryByRole('complementary', { name: 'Quick purchase bar' }),
    ).not.toBeInTheDocument()

    // Scroll past hero
    act(() => {
      observerCallback?.(
        [makeEntry(heroEl, false, -120)],
        {} as IntersectionObserver,
      )
    })

    expect(
      screen.getByRole('complementary', { name: 'Quick purchase bar' }),
    ).toBeInTheDocument()

    // Competing pricing CTA enters view
    act(() => {
      observerCallback?.(
        [makeEntry(pricingEl, true, 400)],
        {} as IntersectionObserver,
      )
    })

    await waitFor(() => {
      expect(
        screen.queryByRole('complementary', { name: 'Quick purchase bar' }),
      ).not.toBeInTheDocument()
    })

    // Pricing leaves view -> reappears
    act(() => {
      observerCallback?.(
        [makeEntry(pricingEl, false, -200)],
        {} as IntersectionObserver,
      )
    })
    expect(
      screen.getByRole('complementary', { name: 'Quick purchase bar' }),
    ).toBeInTheDocument()

    // Modal/drawer suspended -> hides
    rerender(
      <LazyMotion features={domAnimation}>
        <MotionConfig reducedMotion="user">
          <StickyPurchaseBar
            heroTriggerRef={{ current: heroEl }}
            pricingTriggerRef={{ current: pricingEl }}
            finalTriggerRef={{ current: finalEl }}
            footerRef={{ current: footerEl }}
            isSuspended={true}
            onPurchaseClick={vi.fn()}
          />
        </MotionConfig>
      </LazyMotion>,
    )

    await waitFor(() => {
      expect(
        screen.queryByRole('complementary', { name: 'Quick purchase bar' }),
      ).not.toBeInTheDocument()
    })
  })

  it('remains hidden on desktop viewports', () => {
    stubViewport(false)
    const heroEl = document.createElement('div')

    render(
      <LazyMotion features={domAnimation}>
        <MotionConfig reducedMotion="user">
          <StickyPurchaseBar
            heroTriggerRef={{ current: heroEl }}
            pricingTriggerRef={{ current: null }}
            finalTriggerRef={{ current: null }}
            footerRef={{ current: null }}
            isSuspended={false}
            onPurchaseClick={vi.fn()}
          />
        </MotionConfig>
      </LazyMotion>,
    )

    act(() => {
      observerCallback?.(
        [makeEntry(heroEl, false, -150)],
        {} as IntersectionObserver,
      )
    })

    expect(
      screen.queryByRole('complementary', { name: 'Quick purchase bar' }),
    ).not.toBeInTheDocument()
  })
})
