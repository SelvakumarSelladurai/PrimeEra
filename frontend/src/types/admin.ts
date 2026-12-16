export type ProductStatus = 'draft' | 'published' | 'archived'

export interface AdminUser {
  readonly id: string
  readonly full_name: string
  readonly email: string
  readonly is_active: boolean
  readonly last_login_at: string | null
}

export interface AdminCategory {
  readonly id: string
  readonly title: string
  readonly slug: string
  readonly description: string
  readonly display_order: number
  readonly is_active: boolean
  readonly product_count: number
  readonly created_at: string
  readonly updated_at: string
}

export interface ProductFileMeta {
  readonly kind: 'cover' | 'preview' | 'paid_pdf'
  readonly original_filename: string
  readonly mime_type: string
  readonly size_bytes: number
  readonly version: number
  readonly updated_at: string
}

export interface AdminChapter {
  readonly id?: string
  readonly position?: number
  readonly title: string
  readonly description: string
  readonly outcome: string
}

export interface AdminTargetAudienceItem {
  readonly title: string
  readonly description: string
  readonly icon?: string | null
}

export interface AdminProductSummary {
  readonly id: string
  readonly title: string
  readonly slug: string
  readonly subtitle: string
  readonly category_id: string
  readonly category_title: string
  readonly category_slug: string
  readonly category_is_active: boolean
  readonly price_minor: number
  readonly currency: string
  readonly status: ProductStatus
  readonly featured: boolean
  readonly cover_color: string
  readonly cover_url: string | null
  readonly has_cover: boolean
  readonly has_paid_pdf: boolean
  readonly has_preview_pdf: boolean
  readonly chapter_count: number
  readonly published_at: string | null
  readonly created_at: string
  readonly updated_at: string
}

export interface AdminProductDetail extends AdminProductSummary {
  readonly short_description: string
  readonly description: string
  readonly author_name: string
  readonly language: string
  readonly edition: string
  readonly format: 'PDF'
  readonly page_count: number | null
  readonly display_order: number
  readonly inclusions: readonly string[]
  readonly target_audience: readonly AdminTargetAudienceItem[]
  readonly learning_outcomes: readonly string[]
  readonly seo_title: string | null
  readonly seo_description: string | null
  readonly preview_pdf_url: string | null
  readonly cover_file: ProductFileMeta | null
  readonly paid_pdf_file: ProductFileMeta | null
  readonly preview_pdf_file: ProductFileMeta | null
  readonly chapters: readonly AdminChapter[]
  readonly missing_requirements: readonly string[]
  readonly can_publish: boolean
}

export interface AdminProductListResponse {
  readonly items: readonly AdminProductSummary[]
  readonly total: number
  readonly limit: number
  readonly offset: number
}

export interface AdminAuditLog {
  readonly id: string
  readonly admin_user_id: string | null
  readonly admin_email: string | null
  readonly action: string
  readonly entity_type: string
  readonly entity_id: string | null
  readonly summary: string
  readonly created_at: string
}

export interface AdminDashboardData {
  readonly summary: {
    readonly total_books: number
    readonly published_books: number
    readonly draft_books: number
    readonly archived_books: number
    readonly featured_books: number
    readonly total_categories: number
  }
  readonly recently_updated: readonly AdminProductSummary[]
  readonly recently_published: readonly AdminProductSummary[]
  readonly recent_activity: readonly AdminAuditLog[]
}
