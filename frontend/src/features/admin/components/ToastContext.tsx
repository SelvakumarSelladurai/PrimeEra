import { useCallback, useState, type ReactNode } from 'react'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { ToastContext, type ToastInput } from './useToast'

interface ToastItem extends ToastInput {
  readonly id: number
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const showToast = useCallback((toast: ToastInput) => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts((prev) => [...prev, { ...toast, id }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 4500)
  }, [])

  return (
    <ToastContext value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 pl-4"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-surface p-4 shadow-xl ${
              toast.tone === 'error'
                ? 'border-red-300 text-navy'
                : toast.tone === 'success'
                  ? 'border-emerald-300 text-navy'
                  : 'border-navy/15 text-navy'
            }`}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
            ) : toast.tone === 'error' ? (
              <XCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
                aria-hidden="true"
              />
            ) : (
              <Info
                className="mt-0.5 h-5 w-5 shrink-0 text-navy"
                aria-hidden="true"
              />
            )}

            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-semibold text-navy">
                {toast.title}
              </p>
              {toast.description ? (
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                  {toast.description}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-ivory hover:text-navy"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  )
}
