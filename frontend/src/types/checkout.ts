export type PaymentMode = 'razorpay' | 'stub'

export type OrderStatus =
  'pending' | 'paid' | 'failed' | 'refunded' | 'cancelled'

export interface CreateOrderPayload {
  readonly product_slug: string
  readonly full_name: string
  readonly email: string
}

export interface OrderProductSummary {
  readonly slug: string
  readonly title: string
  readonly subtitle: string
  readonly author_name: string
  readonly format: string
  readonly edition: string
  readonly price_minor: number
  readonly currency: 'INR'
  readonly cover_url: string | null
}

export interface CreateOrderResponse {
  readonly order_id: string
  readonly gateway_order_id: string
  readonly amount_minor: number
  readonly currency: 'INR'
  readonly mode: PaymentMode
  readonly key_id: string | null
  readonly buyer_name: string
  readonly buyer_email: string
  readonly product: OrderProductSummary
}

export interface VerifyPaymentPayload {
  readonly order_id: string
  readonly gateway_order_id: string
  readonly gateway_payment_id: string
  readonly gateway_signature: string
}

export interface OrderConfirmationResponse {
  readonly order_id: string
  readonly status: OrderStatus
  readonly amount_minor: number
  readonly currency: 'INR'
  readonly buyer_name: string
  readonly buyer_email: string
  readonly gateway_order_id: string | null
  readonly gateway_payment_id: string | null
  readonly product: OrderProductSummary
  readonly download_token: string | null
  readonly download_page_url: string | null
  readonly download_file_url: string | null
  readonly download_expires_at: string | null
  readonly max_downloads: number | null
  readonly email_delivery_status?: 'pending' | 'sent' | 'failed' | null
}

export interface ResendBuyerDownloadPayload {
  readonly email: string
  readonly product_slug?: string
}

export interface ResendBuyerDownloadResponse {
  readonly message: string
}

export interface DownloadMetadataResponse {
  readonly order_id: string
  readonly product_slug: string
  readonly product_title: string
  readonly product_subtitle: string
  readonly author_name: string
  readonly edition: string
  readonly format: string
  readonly buyer_name: string
  readonly buyer_email: string
  readonly expires_at: string
  readonly downloads_used: number
  readonly max_downloads: number
  readonly remaining_downloads: number
  readonly download_file_url: string
}
