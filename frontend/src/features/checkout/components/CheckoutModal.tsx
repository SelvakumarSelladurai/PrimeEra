import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { ApiError } from '../../../shared/api/http'
import { Button } from '../../../shared/ui/Button'
import { Modal } from '../../../shared/ui/Modal'
import {
  formatMinorCurrency,
  formatMoney,
} from '../../../shared/utils/currency'
import type {
  CreateOrderResponse,
  OrderConfirmationResponse,
} from '../../../types/checkout'
import type { Product } from '../../../types/product'
import {
  createCheckoutOrder,
  resolveDownloadFileUrl,
  simulateStubPayment,
  verifyCheckoutPayment,
} from '../api/checkoutApi'
import { loadRazorpayScript } from '../utils/razorpay'

const guestSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Please enter your full name')
    .max(160, 'Name is too long'),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .max(320, 'Email is too long'),
})

type GuestFormValues = z.infer<typeof guestSchema>

type CheckoutStage = 'details' | 'payment' | 'paid' | 'failed'

interface CheckoutModalProps {
  product: Product | null
  isAdminPreview?: boolean
  onClose: () => void
}

function CheckoutModalBody({
  product,
  isAdminPreview,
  onClose,
}: {
  product: Product
  isAdminPreview: boolean
  onClose: () => void
}) {
  const [stage, setStage] = useState<CheckoutStage>('details')
  const [pendingOrder, setPendingOrder] = useState<CreateOrderResponse | null>(
    null,
  )
  const [confirmation, setConfirmation] =
    useState<OrderConfirmationResponse | null>(null)
  const [isBusy, setIsBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<GuestFormValues>({
    resolver: zodResolver(guestSchema),
    defaultValues: { fullName: '', email: '' },
  })

  async function openRazorpayGateway(order: CreateOrderResponse) {
    if (!order.key_id) {
      setErrorMessage('Payment gateway key is missing. Please contact support.')
      return
    }
    setIsBusy(true)
    setErrorMessage(null)
    try {
      await loadRazorpayScript()
      const RazorpayCtor = window.Razorpay
      if (!RazorpayCtor) {
        throw new Error('Razorpay Checkout could not initialize')
      }

      const instance = new RazorpayCtor({
        key: order.key_id,
        amount: order.amount_minor,
        currency: order.currency,
        name: 'PrimeEra',
        description: order.product.title,
        order_id: order.gateway_order_id,
        prefill: {
          name: order.buyer_name,
          email: order.buyer_email,
        },
        theme: { color: '#101B2D' },
        handler: async (rzpResponse) => {
          setIsBusy(true)
          setErrorMessage(null)
          try {
            const verified = await verifyCheckoutPayment({
              order_id: order.order_id,
              gateway_order_id: rzpResponse.razorpay_order_id,
              gateway_payment_id: rzpResponse.razorpay_payment_id,
              gateway_signature: rzpResponse.razorpay_signature,
            })
            setConfirmation(verified)
            setStage(verified.status === 'paid' ? 'paid' : 'failed')
          } catch (err) {
            setErrorMessage(
              err instanceof ApiError
                ? err.message
                : 'Unable to verify your payment right now.',
            )
            setStage('failed')
          } finally {
            setIsBusy(false)
          }
        },
        modal: {
          ondismiss: () => {
            setIsBusy(false)
          },
        },
      })

      instance.on?.('payment.failed', (failure) => {
        setIsBusy(false)
        setErrorMessage(
          failure.error?.description ||
            'Payment was declined or cancelled. You can retry below.',
        )
        setStage('failed')
      })

      instance.open()
    } catch (err) {
      setIsBusy(false)
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to launch Razorpay Checkout.',
      )
    }
  }

  async function onSubmitDetails(values: GuestFormValues) {
    if (isAdminPreview) {
      setErrorMessage(
        'Purchasing is disabled in Administrator Draft Preview mode.',
      )
      return
    }
    setIsBusy(true)
    setErrorMessage(null)
    try {
      const order = await createCheckoutOrder({
        product_slug: product.slug,
        full_name: values.fullName,
        email: values.email,
      })
      setPendingOrder(order)
      setStage('payment')
      if (order.mode === 'razorpay') {
        await openRazorpayGateway(order)
      } else {
        setIsBusy(false)
      }
    } catch (err) {
      setIsBusy(false)
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Unable to start checkout right now. Please try again.',
      )
    }
  }

  async function handleStubOutcome(outcome: 'paid' | 'failed') {
    if (!pendingOrder) return
    setIsBusy(true)
    setErrorMessage(null)
    try {
      const result = await simulateStubPayment(pendingOrder.order_id, outcome)
      setConfirmation(result)
      setStage(result.status === 'paid' ? 'paid' : 'failed')
      if (result.status !== 'paid') {
        setErrorMessage('Simulated payment failed. You can retry checkout.')
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Unable to complete simulated checkout.',
      )
    } finally {
      setIsBusy(false)
    }
  }

  const badgeLabel =
    stage === 'paid'
      ? 'Purchase Confirmed'
      : stage === 'failed'
        ? 'Payment Incomplete'
        : 'Guest Checkout'

  return (
    <div className="flex flex-col gap-5 p-6 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-navy/15 bg-ivory px-3 py-1.5 text-xs font-semibold tracking-wide text-navy">
          {stage === 'paid' ? (
            <CheckCircle2
              className="h-3.5 w-3.5 text-emerald-700"
              aria-hidden="true"
            />
          ) : (
            <Lock className="h-3.5 w-3.5 text-navy" aria-hidden="true" />
          )}
          <span>{badgeLabel}</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close checkout"
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-navy/20 text-navy transition-colors hover:bg-ivory"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        <h3 id="checkout-modal-title" className="text-xl text-navy">
          {stage === 'paid'
            ? 'Your eBook is ready'
            : stage === 'failed'
              ? 'Payment did not complete'
              : stage === 'payment'
                ? 'Complete your payment'
                : 'Instant digital checkout'}
        </h3>
        <p
          id="checkout-modal-description"
          className="text-sm leading-relaxed text-ink-muted"
        >
          {stage === 'paid'
            ? 'Download your complete PDF copy immediately using the protected link below.'
            : stage === 'failed'
              ? 'No charge was captured. Review the details and try again.'
              : 'No account required. Enter your name and email for your receipt and download link.'}
        </p>
      </div>

      {/* Selected single-book summary */}
      <div className="rounded-xl border border-navy/12 bg-ivory p-4 text-sm">
        <p className="font-display font-semibold text-navy">
          {product.title} · {formatMoney(product.price)} ({product.format})
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          {product.editionLabel} · {product.language}
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-3 text-sm text-red-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {isAdminPreview ? (
        <div className="flex flex-col gap-3">
          <p className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-950">
            Purchasing is disabled while viewing an Administrator Draft Preview.
          </p>
          <Button variant="primary" size="md" fullWidth onClick={onClose}>
            Close Preview
          </Button>
        </div>
      ) : stage === 'details' ? (
        <form
          onSubmit={handleSubmit(onSubmitDetails)}
          noValidate
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="checkout-full-name"
              className="text-sm font-semibold text-navy"
            >
              Full name
            </label>
            <input
              id="checkout-full-name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Mehta"
              {...register('fullName')}
              className="min-h-11 rounded-lg border border-navy/25 bg-surface px-3.5 py-2 text-sm text-navy outline-none focus:border-navy"
            />
            {errors.fullName ? (
              <p className="text-xs font-medium text-red-800">
                {errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="checkout-email"
              className="text-sm font-semibold text-navy"
            >
              Email address
            </label>
            <input
              id="checkout-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register('email')}
              className="min-h-11 rounded-lg border border-navy/25 bg-surface px-3.5 py-2 text-sm text-navy outline-none focus:border-navy"
            />
            {errors.email ? (
              <p className="text-xs font-medium text-red-800">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-navy"
              aria-hidden="true"
            />
            <span>Secured checkout · Amount verified server-side in INR</span>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            fullWidth
            disabled={isBusy}
          >
            {isBusy
              ? 'Preparing order...'
              : `Continue to Pay ${formatMoney(product.price)}`}
          </Button>
        </form>
      ) : stage === 'payment' && pendingOrder ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-navy/12 bg-surface p-4 text-xs text-ink-muted">
            <p className="font-semibold text-navy">
              Order created for {pendingOrder.buyer_email}
            </p>
            <p className="mt-1 font-mono">
              Ref: {pendingOrder.gateway_order_id} ·{' '}
              {formatMinorCurrency(
                pendingOrder.amount_minor,
                pendingOrder.currency,
              )}
            </p>
          </div>

          {pendingOrder.mode === 'stub' ? (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50/70 p-4">
              <p className="text-xs font-semibold text-amber-950">
                Local Development Test Gateway (Razorpay keys not set)
              </p>
              <p className="text-xs leading-relaxed text-amber-950">
                Simulate a payment outcome to test server verification and
                protected PDF delivery end to end.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="primary"
                  size="md"
                  fullWidth
                  disabled={isBusy}
                  onClick={() => void handleStubOutcome('paid')}
                >
                  {isBusy ? 'Processing...' : 'Simulate Successful Payment'}
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  fullWidth
                  disabled={isBusy}
                  onClick={() => void handleStubOutcome('failed')}
                >
                  Simulate Failed Payment
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="primary"
              size="md"
              fullWidth
              disabled={isBusy}
              onClick={() => void openRazorpayGateway(pendingOrder)}
            >
              {isBusy ? 'Waiting for Razorpay...' : 'Open Razorpay Checkout'}
            </Button>
          )}
        </div>
      ) : stage === 'paid' && confirmation ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
            <p className="font-semibold">
              {confirmation.email_delivery_status === 'failed'
                ? `Payment confirmed for ${confirmation.buyer_email} (receipt email queued for retry)`
                : `Receipt & download link sent to ${confirmation.buyer_email}`}
            </p>
            <p className="mt-1 font-mono text-xs">
              Order: {confirmation.order_id}
            </p>
            {confirmation.gateway_payment_id ? (
              <p className="font-mono text-xs">
                Payment: {confirmation.gateway_payment_id}
              </p>
            ) : null}
          </div>

          {confirmation.download_file_url ? (
            <a
              href={resolveDownloadFileUrl(confirmation.download_file_url)}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-navy px-5 py-3 font-display text-sm font-semibold text-ivory transition-colors hover:bg-navy/90"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download eBook (PDF)</span>
            </a>
          ) : null}

          {confirmation.download_page_url ? (
            <Link
              to={confirmation.download_page_url}
              onClick={onClose}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-navy/25 bg-surface px-5 py-3 font-display text-sm font-semibold text-navy transition-colors hover:bg-ivory"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Open Dedicated Download Page</span>
            </Link>
          ) : null}

          {confirmation.max_downloads ? (
            <p className="text-center text-xs text-ink-muted">
              Link valid for up to {confirmation.max_downloads} downloads.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <Button
            variant="primary"
            size="md"
            fullWidth
            onClick={() => {
              setErrorMessage(null)
              setStage(pendingOrder ? 'payment' : 'details')
            }}
          >
            Try Payment Again
          </Button>
          <Button variant="secondary" size="md" fullWidth onClick={onClose}>
            Close
          </Button>
        </div>
      )}
    </div>
  )
}

export function CheckoutModal({
  product,
  isAdminPreview = false,
  onClose,
}: CheckoutModalProps) {
  return (
    <Modal
      isOpen={product !== null}
      onClose={onClose}
      titleId="checkout-modal-title"
      descriptionId="checkout-modal-description"
      maxWidthClass="max-w-md"
    >
      {product ? (
        <CheckoutModalBody
          key={product.slug}
          product={product}
          isAdminPreview={isAdminPreview}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  )
}
