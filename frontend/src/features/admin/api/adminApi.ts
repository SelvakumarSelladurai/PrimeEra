import {
  apiRequest,
  resolveApiUrl,
  setCsrfToken,
  uploadFileWithProgress,
} from '../../../shared/api/http'
import type {
  AdminCategory,
  AdminChapter,
  AdminDashboardData,
  AdminOrderListResponse,
  AdminOrderStatus,
  AdminProductDetail,
  AdminProductListResponse,
  AdminResendEmailResponse,
  AdminTargetAudienceItem,
  AdminUser,
  ProductFileMeta,
  ProductStatus,
  ReissueDownloadResponse,
  RuntimeSettingsStatus,
} from '../../../types/admin'

export interface LoginPayload {
  email: string
  password: string
}

export interface CategoryMutationPayload {
  title: string
  slug?: string | null
  description?: string
  display_order?: number
  is_active?: boolean
}

export interface ProductMutationPayload {
  title: string
  slug?: string | null
  subtitle?: string
  short_description?: string
  description?: string
  category_id: string
  author_name?: string
  language: string
  edition?: string
  format?: 'PDF'
  page_count?: number | null
  cover_color?: string
  price_minor: number
  currency?: 'INR'
  featured?: boolean
  display_order?: number
  inclusions?: string[]
  target_audience?: AdminTargetAudienceItem[]
  learning_outcomes?: string[]
  seo_title?: string | null
  seo_description?: string | null
  chapters?: AdminChapter[]
}

export async function loginAdmin(payload: LoginPayload): Promise<AdminUser> {
  const data = await apiRequest<{ admin: AdminUser; csrf_token: string }>(
    '/api/v1/admin/auth/login',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  )
  setCsrfToken(data.csrf_token)
  return data.admin
}

export async function logoutAdmin(): Promise<void> {
  try {
    await apiRequest('/api/v1/admin/auth/logout', { method: 'POST' })
  } finally {
    setCsrfToken(null)
  }
}

export async function fetchCurrentAdmin(): Promise<AdminUser> {
  const data = await apiRequest<{ admin: AdminUser }>('/api/v1/admin/auth/me')
  return data.admin
}

export async function changeAdminPassword(payload: {
  current_password: string
  new_password: string
  confirm_password: string
}): Promise<{ message: string }> {
  return apiRequest('/api/v1/admin/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminDashboard(): Promise<AdminDashboardData> {
  return apiRequest<AdminDashboardData>('/api/v1/admin/dashboard')
}

export function fetchAdminCategories(): Promise<AdminCategory[]> {
  return apiRequest<AdminCategory[]>('/api/v1/admin/categories')
}

export function createAdminCategory(
  payload: CategoryMutationPayload,
): Promise<AdminCategory> {
  return apiRequest<AdminCategory>('/api/v1/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateAdminCategory(
  id: string,
  payload: Partial<CategoryMutationPayload>,
): Promise<AdminCategory> {
  return apiRequest<AdminCategory>(`/api/v1/admin/categories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminProducts(params?: {
  q?: string
  category_id?: string
  status?: ProductStatus | ''
  featured?: boolean | ''
  sort_by?: 'updated_at' | 'created_at' | 'title' | 'price_minor'
  sort_dir?: 'asc' | 'desc'
  limit?: number
  offset?: number
}): Promise<AdminProductListResponse> {
  const search = new URLSearchParams()
  if (params?.q?.trim()) search.set('q', params.q.trim())
  if (params?.category_id) search.set('category_id', params.category_id)
  if (params?.status) search.set('status', params.status)
  if (typeof params?.featured === 'boolean') {
    search.set('featured', String(params.featured))
  }
  if (params?.sort_by) search.set('sort_by', params.sort_by)
  if (params?.sort_dir) search.set('sort_dir', params.sort_dir)
  if (params?.limit !== undefined) search.set('limit', String(params.limit))
  if (params?.offset !== undefined) search.set('offset', String(params.offset))
  const qs = search.toString()
  return apiRequest<AdminProductListResponse>(
    `/api/v1/admin/products${qs ? `?${qs}` : ''}`,
  )
}

export function fetchAdminProduct(id: string): Promise<AdminProductDetail> {
  return apiRequest<AdminProductDetail>(`/api/v1/admin/products/${id}`)
}

export function createAdminProduct(
  payload: ProductMutationPayload,
): Promise<AdminProductDetail> {
  return apiRequest<AdminProductDetail>('/api/v1/admin/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateAdminProduct(
  id: string,
  payload: Partial<ProductMutationPayload>,
): Promise<AdminProductDetail> {
  return apiRequest<AdminProductDetail>(`/api/v1/admin/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function publishAdminProduct(id: string): Promise<AdminProductDetail> {
  return apiRequest<AdminProductDetail>(
    `/api/v1/admin/products/${id}/publish`,
    {
      method: 'POST',
    },
  )
}

export function unpublishAdminProduct(id: string): Promise<AdminProductDetail> {
  return apiRequest<AdminProductDetail>(
    `/api/v1/admin/products/${id}/unpublish`,
    { method: 'POST' },
  )
}

export function archiveAdminProduct(id: string): Promise<AdminProductDetail> {
  return apiRequest<AdminProductDetail>(
    `/api/v1/admin/products/${id}/archive`,
    {
      method: 'POST',
    },
  )
}

export function restoreAdminProduct(id: string): Promise<AdminProductDetail> {
  return apiRequest<AdminProductDetail>(
    `/api/v1/admin/products/${id}/restore`,
    {
      method: 'POST',
    },
  )
}

export function uploadProductCover(
  id: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<ProductFileMeta> {
  return uploadFileWithProgress<ProductFileMeta>(
    `/api/v1/admin/products/${id}/cover`,
    file,
    onProgress,
  )
}

export function uploadPaidPdf(
  id: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<ProductFileMeta> {
  return uploadFileWithProgress<ProductFileMeta>(
    `/api/v1/admin/products/${id}/paid-pdf`,
    file,
    onProgress,
  )
}

export function uploadPreviewPdf(
  id: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<ProductFileMeta> {
  return uploadFileWithProgress<ProductFileMeta>(
    `/api/v1/admin/products/${id}/preview-pdf`,
    file,
    onProgress,
  )
}

export function deletePreviewPdf(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/admin/products/${id}/preview-pdf`, {
    method: 'DELETE',
  })
}

export function resolveAdminAssetUrl(path: string | null): string | null {
  return path ? resolveApiUrl(path) : null
}

export function fetchAdminOrders(params?: {
  q?: string
  status?: AdminOrderStatus | ''
  limit?: number
  offset?: number
}): Promise<AdminOrderListResponse> {
  const search = new URLSearchParams()
  if (params?.q) search.set('q', params.q)
  if (params?.status) search.set('status', params.status)
  if (params?.limit) search.set('limit', String(params.limit))
  if (params?.offset) search.set('offset', String(params.offset))
  const qs = search.toString()
  return apiRequest<AdminOrderListResponse>(
    `/api/v1/admin/orders${qs ? `?${qs}` : ''}`,
  )
}

export function reissueOrderDownload(
  orderId: string,
): Promise<ReissueDownloadResponse> {
  return apiRequest<ReissueDownloadResponse>(
    `/api/v1/admin/orders/${encodeURIComponent(orderId)}/reissue-download`,
    { method: 'POST' },
  )
}

export function resendOrderEmail(
  orderId: string,
): Promise<AdminResendEmailResponse> {
  return apiRequest<AdminResendEmailResponse>(
    `/api/v1/admin/orders/${encodeURIComponent(orderId)}/resend-email`,
    { method: 'POST' },
  )
}

export function fetchRuntimeSettingsStatus(): Promise<RuntimeSettingsStatus> {
  return apiRequest<RuntimeSettingsStatus>('/api/v1/admin/settings/status')
}
