import { apiRequest, resolveApiUrl } from '../../../shared/api/http'
import type {
  CreateOrderPayload,
  CreateOrderResponse,
  DownloadMetadataResponse,
  OrderConfirmationResponse,
  ResendBuyerDownloadPayload,
  ResendBuyerDownloadResponse,
  VerifyPaymentPayload,
} from '../../../types/checkout'

export function createCheckoutOrder(
  payload: CreateOrderPayload,
): Promise<CreateOrderResponse> {
  return apiRequest<CreateOrderResponse>('/api/v1/checkout/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function verifyCheckoutPayment(
  payload: VerifyPaymentPayload,
): Promise<OrderConfirmationResponse> {
  return apiRequest<OrderConfirmationResponse>('/api/v1/checkout/verify', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function simulateStubPayment(
  orderId: string,
  outcome: 'paid' | 'failed',
): Promise<OrderConfirmationResponse> {
  return apiRequest<OrderConfirmationResponse>(
    `/api/v1/checkout/orders/${encodeURIComponent(orderId)}/simulate`,
    {
      method: 'POST',
      body: JSON.stringify({ outcome }),
    },
  )
}

export function fetchDownloadMetadata(
  token: string,
): Promise<DownloadMetadataResponse> {
  return apiRequest<DownloadMetadataResponse>(
    `/api/v1/downloads/${encodeURIComponent(token)}`,
  )
}

export function resolveDownloadFileUrl(path: string): string {
  return resolveApiUrl(path)
}

export function resendBuyerDownloadLink(
  payload: ResendBuyerDownloadPayload,
): Promise<ResendBuyerDownloadResponse> {
  return apiRequest<ResendBuyerDownloadResponse>(
    '/api/v1/checkout/resend-download',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  )
}
