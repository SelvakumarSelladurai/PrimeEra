import { describe, expect, it } from 'vitest'
import { landingContent, testimonials } from './landing'
import { site } from './site'

describe('landing and site configuration', () => {
  it('keeps testimonials empty until genuine reviews exist', () => {
    expect(testimonials).toEqual([])
  })

  it('does not publish fabricated contact details, social links, or legal hrefs', () => {
    expect(site.contactEmail).toBeNull()
    expect(site.instagramUrl).toBeNull()
    for (const link of site.legalLinks) {
      expect(link.href).toBeNull()
      expect(link.statusLabel).toBe('Pending confirmation')
    }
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
