import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import type { IconName } from '../../../types/landing'
import type { Product } from '../../../types/product'
import { LandingPage } from '../../landing/LandingPage'
import { fetchAdminProduct, resolveAdminAssetUrl } from '../api/adminApi'

const VALID_ICONS = new Set<IconName>([
  'zap',
  'book-open',
  'shield-check',
  'user-check',
  'graduation-cap',
  'briefcase',
  'repeat',
  'compass',
  'sparkles',
])

export function AdminProductPreviewPage() {
  const { id } = useParams()

  const productQuery = useQuery({
    queryKey: ['admin-product', id],
    queryFn: () => fetchAdminProduct(id!),
    enabled: Boolean(id),
  })

  if (productQuery.isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-ivory p-8 text-sm text-ink-muted">
        Loading administrator preview…
      </div>
    )
  }

  if (productQuery.isError || !productQuery.data) {
    return (
      <main className="flex min-h-svh flex-col items-center justify-center gap-4 bg-ivory p-8 text-center">
        <h1 className="text-2xl text-navy">Preview unavailable</h1>
        <Link
          to="/admin/products"
          className="font-medium text-navy underline underline-offset-4"
        >
          Back to eBooks
        </Link>
      </main>
    )
  }

  const dto = productQuery.data
  const mapped: Product = {
    id: dto.id,
    slug: dto.slug,
    title: dto.title,
    subtitle: dto.subtitle,
    shortDescription: dto.short_description,
    description: dto.description || dto.short_description || dto.subtitle,
    authorName: dto.author_name,
    pageCount: dto.page_count,
    category: {
      slug: dto.category_slug,
      name: dto.category_title,
    },
    categoryLabel: dto.category_title,
    editionLabel: `${dto.edition} · ${dto.language}`,
    format: dto.format,
    language: dto.language,
    coverColor: dto.cover_color,
    coverUrl: resolveAdminAssetUrl(dto.cover_url),
    previewPdfUrl: resolveAdminAssetUrl(dto.preview_pdf_url),
    hasPreview: dto.has_preview_pdf,
    featured: dto.featured,
    price: {
      amountMinor: dto.price_minor,
      currency: 'INR',
    },
    isPlaceholder: false,
    seoTitle: dto.seo_title,
    seoDescription: dto.seo_description,
    inclusions: dto.inclusions,
    targetAudience: dto.target_audience.map((item) => ({
      title: item.title,
      description: item.description,
      icon:
        item.icon && VALID_ICONS.has(item.icon as IconName)
          ? (item.icon as IconName)
          : 'compass',
    })),
    learningOutcomes: dto.learning_outcomes,
    chapters: dto.chapters.map((chapter, idx) => ({
      number: String(chapter.position ?? idx + 1).padStart(2, '0'),
      title: chapter.title,
      description: chapter.description,
      outcome: chapter.outcome,
    })),
    previewPages: [],
  }

  return <LandingPage product={mapped} isAdminPreview adminProductId={dto.id} />
}
