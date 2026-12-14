import { describe, expect, it } from 'vitest'
import { getProductBySlug, primaryProduct, products } from './product'

describe('product configuration', () => {
  it('defines the placeholder primary product with minor-unit INR pricing', () => {
    expect(products).toHaveLength(1)
    expect(primaryProduct.title).toBe('The Next Era')
    expect(primaryProduct.format).toBe('PDF')
    expect(primaryProduct.language).toBe('English')
    expect(primaryProduct.price).toEqual({
      amountMinor: 19900,
      currency: 'INR',
    })
    expect(primaryProduct.isPlaceholder).toBe(true)
  })

  it('includes six ordered chapters and sample preview pages', () => {
    expect(primaryProduct.chapters.map((c) => c.number)).toEqual([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
    ])
    expect(primaryProduct.previewPages.map((p) => p.kind)).toEqual([
      'cover',
      'toc',
      'excerpt',
      'excerpt',
      'excerpt',
    ])
  })

  it('supports slug lookup for future multi-product expansion', () => {
    expect(getProductBySlug('the-next-era')).toBe(primaryProduct)
    expect(getProductBySlug('unknown')).toBeUndefined()
  })
})
