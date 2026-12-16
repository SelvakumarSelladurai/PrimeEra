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
    readonly paid_orders_count?: number
    readonly paid_revenue_minor?: number
  }
  readonly recently_updated: readonly AdminProductSummary[]
  readonly recently_published: readonly AdminProductSummary[]
  readonly recent_activity: readonly AdminAuditLog[]
}

export type AdminOrderStatus =
  'pending' | 'paid' | 'failed' | 'refunded' | 'cancelled'

export interface AdminOrderItem {
  readonly id: string
  readonly product_id: string
  readonly product_title: string
  readonly product_slug: string
  readonly full_name: string
  readonly email: string
  readonly amount_minor: number
  readonly currency: string
  readonly status: AdminOrderStatus
  readonly gateway_order_id: string | null
  readonly gateway_payment_id: string | null
  readonly downloads_used: number
  readonly active_token_expires_at: string | null
  readonly latest_email_status?: 'pending' | 'sent' | 'failed' | null
  readonly latest_email_attempts?: number
  readonly latest_email_updated_at?: string | null
  readonly created_at: string
  readonly updated_at: string
}

export interface AdminOrderListResponse {
  readonly items: readonly AdminOrderItem[]
  readonly total: number
  readonly limit: number
  readonly offset: number
}

export interface ReissueDownloadResponse {
  readonly order_id: string
  readonly download_token: string
  readonly download_page_url: string
  readonly download_file_url: string
  readonly expires_at: string
  readonly max_downloads: number
}

export interface AdminResendEmailResponse {
  readonly order_id: string
  readonly delivery_id: string
  readonly status: 'pending' | 'sent' | 'failed'
  readonly attempts: number
  readonly provider_message_id: string | null
  readonly expires_at: string
}

export interface RuntimeSettingsStatus {
  readonly app_env: string
  readonly payment_provider: 'razorpay' | 'stub'
  readonly razorpay_key_id_masked: string | null
  readonly razorpay_webhook_configured: boolean
  readonly webhook_path: string
  readonly email_provider: 'resend' | 'smtp' | 'console'
  readonly email_from: string
  readonly storage_provider: 'local' | 'r2'
  readonly download_token_ttl_hours: number
  readonly download_max_attempts: number
  readonly serve_frontend: boolean
}
