import { apiRequest, resolveApiUrl } from '../../../shared/api/http'
import type { IconName } from '../../../types/landing'
import type {
  Category,
  Product,
  ProductAudienceItem,
} from '../../../types/product'

export interface PublicBookSummaryDto {
  readonly slug: string
  readonly title: string
  readonly subtitle: string
  readonly short_description: string
  readonly category: string
  readonly category_title: string
  readonly author_name: string
  readonly price_minor: number
  readonly currency: 'INR'
  readonly language: string
  readonly edition: string
  readonly format: 'PDF'
  readonly page_count: number | null
  readonly cover_color: string
  readonly featured: boolean
  readonly cover_url: string | null
  readonly has_preview: boolean
}

export interface PublicBookDetailDto extends PublicBookSummaryDto {
  readonly description: string
  readonly preview_pdf_url: string | null
  readonly inclusions: readonly string[]
  readonly target_audience: readonly {
    readonly title: string
    readonly description: string
    readonly icon?: string | null
  }[]
  readonly learning_outcomes: readonly string[]
  readonly seo_title: string | null
  readonly seo_description: string | null
  readonly published_at: string | null
  readonly chapters: readonly {
    readonly position: number
    readonly title: string
    readonly description: string
    readonly outcome: string
  }[]
}

export interface PublicCategoryDto {
  readonly slug: string
  readonly title: string
  readonly description: string
  readonly published_book_count: number
}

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

function toIconName(raw: string | null | undefined): IconName {
  if (raw && VALID_ICONS.has(raw as IconName)) {
    return raw as IconName
  }
  return 'compass'
}

export function mapPublicSummaryToProduct(dto: PublicBookSummaryDto): Product {
  return {
    id: dto.slug,
    slug: dto.slug,
    title: dto.title,
    subtitle: dto.subtitle,
    shortDescription: dto.short_description,
    description: dto.short_description || dto.subtitle,
    authorName: dto.author_name,
    pageCount: dto.page_count,
    category: {
      slug: dto.category,
      name: dto.category_title,
    },
    categoryLabel: dto.category_title,
    editionLabel: `${dto.edition} · ${dto.language}`,
    format: dto.format,
    language: dto.language,
    coverColor: dto.cover_color,
    coverUrl: dto.cover_url ? resolveApiUrl(dto.cover_url) : null,
    hasPreview: dto.has_preview,
    featured: dto.featured,
    price: {
      amountMinor: dto.price_minor,
      currency: dto.currency,
    },
    isPlaceholder: false,
    inclusions: [],
    chapters: [],
    previewPages: [],
  }
}

export function mapPublicDetailToProduct(dto: PublicBookDetailDto): Product {
  const audience: ProductAudienceItem[] = dto.target_audience.map((item) => ({
    title: item.title,
    description: item.description,
    icon: toIconName(item.icon),
  }))

  return {
    ...mapPublicSummaryToProduct(dto),
    description: dto.description || dto.short_description || dto.subtitle,
    previewPdfUrl: dto.preview_pdf_url
      ? resolveApiUrl(dto.preview_pdf_url)
      : null,
    inclusions: dto.inclusions,
    targetAudience: audience,
    learningOutcomes: dto.learning_outcomes,
    seoTitle: dto.seo_title,
    seoDescription: dto.seo_description,
    chapters: dto.chapters.map((chapter) => ({
      number: String(chapter.position).padStart(2, '0'),
      title: chapter.title,
      description: chapter.description,
      outcome: chapter.outcome,
    })),
  }
}

export async function fetchPublicCategories(): Promise<Category[]> {
  const rows = await apiRequest<PublicCategoryDto[]>('/api/v1/categories')
  return rows.map((row) => ({
    slug: row.slug,
    name: row.title,
    description: row.description,
    publishedBookCount: row.published_book_count,
  }))
}

export async function fetchPublicProducts(params?: {
  category?: string
  q?: string
  limit?: number
  offset?: number
}): Promise<Product[]> {
  const search = new URLSearchParams()
  if (params?.category) search.set('category', params.category)
  if (params?.q?.trim()) search.set('q', params.q.trim())
  if (params?.limit) search.set('limit', String(params.limit))
  if (params?.offset) search.set('offset', String(params.offset))

  const qs = search.toString()
  const rows = await apiRequest<PublicBookSummaryDto[]>(
    `/api/v1/products${qs ? `?${qs}` : ''}`,
  )
  return rows.map(mapPublicSummaryToProduct)
}

export async function fetchPublicProductBySlug(slug: string): Promise<Product> {
  const detail = await apiRequest<PublicBookDetailDto>(
    `/api/v1/products/${encodeURIComponent(slug)}`,
  )
  return mapPublicDetailToProduct(detail)
}
