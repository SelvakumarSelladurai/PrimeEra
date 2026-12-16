import { describe, expect, it } from 'vitest'
import { landingContent, testimonials } from './landing'
import { site } from './site'

describe('landing and site configuration', () => {
  it('keeps testimonials empty until genuine reviews exist', () => {
    expect(testimonials).toEqual([])
  })

  it('does not publish fabricated contact details or social links when unset, and links legal routes', () => {
    expect(site.contactEmail).toBeNull()
    expect(site.instagramUrl).toBeNull()
    expect(site.legalLinks.map((item) => item.href)).toEqual([
      '/privacy',
      '/terms',
      '/refund-policy',
    ])
  })

  it('provides four core benefits and seven FAQ items with pending policy flags', () => {
    expect(landingContent.benefits.items).toHaveLength(4)
    expect(landingContent.faq.items).toHaveLength(7)
    const pendingItems = landingContent.faq.items.filter(
      (item) => item.isPendingPolicy,
    )
    expect(pendingItems.length).toBeGreaterThanOrEqual(4)
  })
})
