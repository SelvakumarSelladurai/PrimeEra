import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { z } from 'zod'
import { ApiError } from '../../../shared/api/http'
import { Button } from '../../../shared/ui/Button'
import { Wordmark } from '../../../shared/ui/Wordmark'
import { fetchCurrentAdmin, loginAdmin } from '../api/adminApi'

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

type LoginValues = z.infer<typeof loginSchema>

export function AdminLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const sessionQuery = useQuery({
    queryKey: ['admin-me'],
    queryFn: fetchCurrentAdmin,
    retry: false,
    staleTime: 60_000,
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const mutation = useMutation({
    mutationFn: loginAdmin,
    onSuccess: (admin) => {
      queryClient.setQueryData(['admin-me'], admin)
      const redirectTo =
        (location.state as { from?: string } | null)?.from || '/admin'
      navigate(redirectTo, { replace: true })
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setServerError(err.message)
      } else {
        setServerError('Unable to sign in right now. Please try again.')
      }
    },
  })

  if (sessionQuery.data) {
    return <Navigate to="/admin" replace />
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-svh flex-col items-center justify-center bg-ivory px-4 py-12 outline-none"
    >
      <div className="w-full max-w-md rounded-2xl border border-navy/12 bg-surface p-7 shadow-[0_24px_60px_-32px_rgba(16,27,45,0.28)] sm:p-9">
        <div className="flex flex-col items-center gap-3 text-center">
          <Wordmark size="md" />
          <div aria-hidden="true" className="h-0.5 w-12 bg-gold" />
          <div className="mt-1 inline-flex items-center gap-2 rounded-full border border-navy/12 bg-ivory px-3 py-1 text-xs font-semibold tracking-wider text-ink-muted uppercase">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Owner Portal</span>
          </div>
          <h1 className="text-2xl text-navy sm:text-3xl">
            Administrator Sign In
          </h1>
          <p className="text-sm text-ink-muted">
            Sign in to upload eBooks, manage categories, and publish editions.
          </p>
        </div>

        <form
          onSubmit={handleSubmit((values) => {
            setServerError(null)
            mutation.mutate(values)
          })}
          noValidate
          className="mt-7 flex flex-col gap-5"
        >
          {serverError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
            >
              {serverError}
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="admin-email"
              className="text-sm font-semibold text-navy"
            >
              Email address
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
              className="min-h-11 rounded-lg border border-navy/25 bg-surface px-3.5 py-2.5 text-sm text-navy focus:border-navy focus:outline-none"
            />
            {errors.email ? (
              <p className="text-xs font-medium text-red-700" role="alert">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="admin-password"
              className="text-sm font-semibold text-navy"
            >
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                {...register('password')}
                className="min-h-11 w-full rounded-lg border border-navy/25 bg-surface py-2.5 pr-12 pl-3.5 text-sm text-navy focus:border-navy focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:text-navy"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password ? (
              <p className="text-xs font-medium text-red-700" role="alert">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Signing in…' : 'Sign In'}
          </Button>
        </form>

        <div className="mt-6 border-t border-navy/10 pt-5 text-center text-xs text-ink-muted">
          <Link
            to="/"
            className="font-medium text-navy underline underline-offset-4"
          >
            Return to public storefront
          </Link>
        </div>
      </div>
    </main>
  )
}
