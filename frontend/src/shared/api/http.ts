const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

let memoryCsrfToken: string | null = null

export function setCsrfToken(token: string | null): void {
  memoryCsrfToken = token
}

export function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const prefix = `${encodeURIComponent(name)}=`
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim()
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length))
    }
  }
  return null
}

export function getCsrfToken(): string | null {
  return memoryCsrfToken ?? readCookie('primeera_admin_csrf')
}

export class ApiError extends Error {
  readonly status: number
  readonly requestId: string | null

  constructor(
    status: number,
    message: string,
    requestId: string | null = null,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.requestId = requestId
  }
}

export function resolveApiUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`
}

function parseErrorPayload(
  rawText: string,
  fallbackStatus: number,
): { message: string; requestId: string | null } {
  try {
    const parsed = JSON.parse(rawText) as {
      error?: unknown
      detail?: unknown
      request_id?: unknown
    }
    const requestId =
      typeof parsed.request_id === 'string' ? parsed.request_id : null
    if (typeof parsed.error === 'string' && parsed.error) {
      return { message: parsed.error, requestId }
    }
    if (typeof parsed.detail === 'string' && parsed.detail) {
      return { message: parsed.detail, requestId }
    }
  } catch {
    // ignore JSON parse failure
  }
  return { message: `Request failed (${fallbackStatus})`, requestId: null }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase()
  const headers = new Headers(init.headers)
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method)

  if (init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  if (isMutation) {
    const csrf = getCsrfToken()
    if (csrf) {
      headers.set('X-CSRF-Token', csrf)
    }
  }

  const response = await fetch(resolveApiUrl(path), {
    ...init,
    method,
    headers,
    credentials: 'include',
  })

  if (response.status === 204) {
    return undefined as T
  }

  const rawText = await response.text()
  if (!response.ok) {
    const { message, requestId } = parseErrorPayload(rawText, response.status)
    throw new ApiError(response.status, message, requestId)
  }

  if (!rawText) {
    return undefined as T
  }

  return JSON.parse(rawText) as T
}

export function uploadFileWithProgress<T>(
  path: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', resolveApiUrl(path), true)
    xhr.withCredentials = true

    const csrf = getCsrfToken()
    if (csrf) {
      xhr.setRequestHeader('X-CSRF-Token', csrf)
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress?.(
          Math.min(100, Math.round((event.loaded / event.total) * 100)),
        )
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as T)
        } catch {
          reject(new ApiError(xhr.status, 'Invalid response from server'))
        }
        return
      }
      const { message, requestId } = parseErrorPayload(
        xhr.responseText,
        xhr.status,
      )
      reject(new ApiError(xhr.status, message, requestId))
    }

    xhr.onerror = () => {
      reject(new ApiError(0, 'Network error while uploading file'))
    }

    const formData = new FormData()
    formData.append('file', file)
    xhr.send(formData)
  })
}
