import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { ApiError } from '../../../shared/api/http'
import { Button } from '../../../shared/ui/Button'
import { changeAdminPassword } from '../api/adminApi'
import { useToast } from '../components/useToast'
import { AdminLayout } from '../layouts/AdminLayout'
import { useAdminUser } from '../layouts/useAdminUser'

const passwordSchema = z
  .object({
    current_password: z.string().min(1, 'Current password is required'),
    new_password: z
      .string()
      .min(12, 'New password must be at least 12 characters'),
    confirm_password: z.string().min(12, 'Please confirm the new password'),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: 'New passwords do not match',
    path: ['confirm_password'],
  })

type PasswordValues = z.infer<typeof passwordSchema>

function SettingsContent() {
  const admin = useAdminUser()
  const { showToast } = useToast()
  const [showPasswords, setShowPasswords] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      current_password: '',
      new_password: '',
      confirm_password: '',
    },
  })

  const mutation = useMutation({
    mutationFn: changeAdminPassword,
    onSuccess: () => {
      reset()
      showToast({
        tone: 'success',
        title: 'Password updated',
        description: 'Other active sessions have been revoked.',
      })
    },
    onError: (err) => {
      setServerError(
        err instanceof ApiError ? err.message : 'Unable to update password.',
      )
    },
  })

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Account Summary */}
      <section className="rounded-xl border border-navy/12 bg-surface p-6 lg:col-span-5">
        <div className="flex items-center gap-2.5 text-navy">
          <ShieldCheck className="h-5 w-5 text-gold" aria-hidden="true" />
          <h2 className="text-lg font-bold">Owner Account</h2>
        </div>

        <dl className="mt-5 flex flex-col gap-3 text-sm">
          <div>
            <dt className="text-xs font-semibold text-ink-muted uppercase">
              Full Name
            </dt>
            <dd className="mt-0.5 font-semibold text-navy">
              {admin.full_name}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-ink-muted uppercase">
              Email
            </dt>
            <dd className="mt-0.5 text-navy">{admin.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-ink-muted uppercase">
              Last Sign In
            </dt>
            <dd className="mt-0.5 text-ink-muted">
              {admin.last_login_at
                ? new Date(admin.last_login_at).toLocaleString()
                : 'Current session'}
            </dd>
          </div>
        </dl>

        <div className="mt-6 rounded-lg border border-navy/10 bg-ivory p-4 text-xs leading-relaxed text-ink-muted">
          <p className="font-semibold text-navy">CLI Password Recovery</p>
          <p className="mt-1">
            If locked out, run{' '}
            <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-navy">
              uv run python -m app.cli reset-admin-password
            </code>{' '}
            in the backend environment.
          </p>
        </div>
      </section>

      {/* Change Password */}
      <section className="rounded-xl border border-navy/12 bg-surface p-6 lg:col-span-7">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-navy">
            <KeyRound className="h-5 w-5 text-gold" aria-hidden="true" />
            <h2 className="text-lg font-bold">Change Password</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-navy/15 px-3 text-xs font-semibold text-navy hover:bg-ivory"
          >
            {showPasswords ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show</span>
              </>
            )}
          </button>
        </div>

        <form
          onSubmit={handleSubmit((values) => {
            setServerError(null)
            mutation.mutate(values)
          })}
          noValidate
          className="mt-5 flex flex-col gap-4"
        >
          {serverError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-900"
            >
              {serverError}
            </div>
          ) : null}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="current-password"
              className="text-sm font-semibold text-navy"
            >
              Current Password
            </label>
            <input
              id="current-password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="current-password"
              {...register('current_password')}
              className="min-h-11 rounded-lg border border-navy/25 px-3.5 py-2 text-sm text-navy"
            />
            {errors.current_password ? (
              <p className="text-xs text-red-700">
                {errors.current_password.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="new-password"
              className="text-sm font-semibold text-navy"
            >
              New Password (minimum 12 characters)
            </label>
            <input
              id="new-password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              {...register('new_password')}
              className="min-h-11 rounded-lg border border-navy/25 px-3.5 py-2 text-sm text-navy"
            />
            {errors.new_password ? (
              <p className="text-xs text-red-700">
                {errors.new_password.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="confirm-password"
              className="text-sm font-semibold text-navy"
            >
              Confirm New Password
            </label>
            <input
              id="confirm-password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              {...register('confirm_password')}
              className="min-h-11 rounded-lg border border-navy/25 px-3.5 py-2 text-sm text-navy"
            />
            {errors.confirm_password ? (
              <p className="text-xs text-red-700">
                {errors.confirm_password.message}
              </p>
            ) : null}
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'Updating…' : 'Update Password'}
            </Button>
          </div>
        </form>
      </section>
    </div>
  )
}

export function AdminSettingsPage() {
  return (
    <AdminLayout
      title="Settings"
      breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Settings' }]}
    >
      <SettingsContent />
    </AdminLayout>
  )
}
