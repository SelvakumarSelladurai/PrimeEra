export interface RazorpaySuccessResponse {
  readonly razorpay_payment_id: string
  readonly razorpay_order_id: string
  readonly razorpay_signature: string
}

export interface RazorpayCheckoutOptions {
  readonly key: string
  readonly amount: number
  readonly currency: string
  readonly name: string
  readonly description: string
  readonly order_id: string
  readonly prefill: {
    readonly name: string
    readonly email: string
  }
  readonly theme?: {
    readonly color?: string
  }
  readonly handler: (response: RazorpaySuccessResponse) => void
  readonly modal?: {
    readonly ondismiss?: () => void
  }
}

interface RazorpayInstance {
  open: () => void
  on?: (
    event: string,
    handler: (response: { error?: { description?: string } }) => void,
  ) => void
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance
  }
}

let razorpayLoadPromise: Promise<void> | null = null

export function loadRazorpayScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser window is unavailable'))
  }
  if (window.Razorpay) {
    return Promise.resolve()
  }
  if (razorpayLoadPromise) {
    return razorpayLoadPromise
  }

  razorpayLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-primeera-razorpay="true"]',
    )
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener(
        'error',
        () => reject(new Error('Unable to load Razorpay Checkout')),
        { once: true },
      )
      return
    }

    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.dataset.primeeraRazorpay = 'true'
    script.onload = () => resolve()
    script.onerror = () => {
      razorpayLoadPromise = null
      reject(new Error('Unable to load Razorpay Checkout'))
    }
    document.head.appendChild(script)
  })

  return razorpayLoadPromise
}
