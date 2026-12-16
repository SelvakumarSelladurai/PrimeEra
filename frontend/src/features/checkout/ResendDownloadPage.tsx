import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, CheckCircle2, Mail } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { ApiError } from '../../shared/api/http'
import { Button } from '../../shared/ui/Button'
import { Wordmark } from '../../shared/ui/Wordmark'
import { resendBuyerDownloadLink } from './api/checkoutApi'

const resendSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Enter the email address used at checkout')
    .max(320),
})

type ResendValues = z.infer<typeof resendSchema>

export function ResendDownloadPage() {
  const [confirmation, setConfirmation] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResendValues>({
    resolver: zodResolver(resendSchema),
    defaultValues: { email: '' },
  })

  async function onSubmit(values: ResendValues) {
    setServerError(null)
    setConfirmation(null)
    try {
      const res = await resendBuyerDownloadLink({ email: values.email })
      setConfirmation(res.message)
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err.message
          : 'Unable to process your request right now.',
      )
    }
  }

  return (
    <div className="flex min-h-svh flex-col bg-ivory px-4 py-10 text-navy sm:px-6">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between">
        <Link to="/" className="rounded-md" aria-label="PrimeEra home">
          <Wordmark tone="light" size="md" />
        </Link>
        <Link
          to="/books"
          className="inline-flex min-h-11 items-center rounded-lg border border-navy/20 px-4 py-2 text-sm font-semibold text-navy hover:bg-surface"
        >
          Browse Books
        </Link>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center py-12 outline-none"
      >
        <div className="w-full rounded-2xl border border-navy/12 bg-surface p-7 shadow-[0_24px_60px_-32px_rgba(16,27,45,0.22)] sm:p-9">
          <div className="inline-flex items-center gap-2 rounded-full border border-navy/15 bg-ivory px-3 py-1 text-xs font-semibold tracking-wider text-ink-muted uppercase">
            <Mail className="h-3.5 w-3.5 text-navy" aria-hidden="true" />
            <span>Reader Access</span>
          </div>

          <h1 className="mt-4 text-2xl text-navy sm:text-3xl">
            Resend download link
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Enter the email address you used at checkout to receive a fresh
            protected PDF download link for your latest purchase.
          </p>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="mt-6 flex flex-col gap-4"
          >
            {confirmation ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-950"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{confirmation}</span>
              </div>
            ) : null}

            {serverError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-3 text-sm text-red-900"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{serverError}</span>
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="resend-email"
                className="text-sm font-semibold text-navy"
              >
                Email address
              </label>
              <input
                id="resend-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register('email')}
                className="min-h-11 rounded-lg border border-navy/25 bg-ivory px-3.5 py-2 text-sm text-navy outline-none focus:border-navy"
              />
              {errors.email ? (
                <p className="text-xs font-medium text-red-800">
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Sending...' : 'Send Fresh Download Link'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
