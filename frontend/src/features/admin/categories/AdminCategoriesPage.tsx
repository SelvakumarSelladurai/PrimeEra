import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Edit3, Plus, X } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { ApiError } from '../../../shared/api/http'
import { Button } from '../../../shared/ui/Button'
import { Modal } from '../../../shared/ui/Modal'
import { slugifyTitle } from '../../../shared/utils/slug'
import type { AdminCategory } from '../../../types/admin'
import {
  createAdminCategory,
  fetchAdminCategories,
  updateAdminCategory,
} from '../api/adminApi'
import { useToast } from '../components/useToast'
import { AdminLayout } from '../layouts/AdminLayout'

const categorySchema = z.object({
  title: z.string().trim().min(1, 'Category title is required').max(200),
  slug: z
    .string()
    .trim()
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      'Slug must use lowercase letters, numbers, and hyphens',
    )
    .max(120),
  description: z.string().max(1000),
  display_order: z.coerce.number().int().min(0).max(10000),
  is_active: z.boolean(),
})

type CategoryFormInput = z.input<typeof categorySchema>
type CategoryFormValues = z.output<typeof categorySchema>

function CategoryFormModal({
  isOpen,
  editing,
  onClose,
}: {
  isOpen: boolean
  editing: AdminCategory | null
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [slugTouched, setSlugTouched] = useState(Boolean(editing))
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CategoryFormInput, unknown, CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      title: editing?.title ?? '',
      slug: editing?.slug ?? '',
      description: editing?.description ?? '',
      display_order: editing?.display_order ?? 0,
      is_active: editing?.is_active ?? true,
    },
  })

  const watchedIsActive = useWatch({ control, name: 'is_active' })

  const mutation = useMutation({
    mutationFn: (values: CategoryFormValues) =>
      editing
        ? updateAdminCategory(editing.id, values)
        : createAdminCategory(values),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ['admin-categories'] })
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
      await queryClient.invalidateQueries({ queryKey: ['public-categories'] })
      await queryClient.invalidateQueries({ queryKey: ['public-products'] })
      showToast({
        tone: 'success',
        title: editing ? 'Category updated' : 'Category created',
        description: saved.title,
      })
      onClose()
    },
    onError: (err) => {
      setServerError(
        err instanceof ApiError ? err.message : 'Unable to save category.',
      )
    },
  })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      titleId="category-modal-title"
      maxWidthClass="max-w-lg"
    >
      <div className="p-6">
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-navy/10 pb-3">
          <h2 id="category-modal-title" className="text-xl text-navy">
            {editing ? 'Edit Category' : 'Add Category'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category modal"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-navy/15 text-navy hover:bg-ivory"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((values) => {
            setServerError(null)
            mutation.mutate(values)
          })}
          noValidate
          className="flex flex-col gap-4"
        >
          {serverError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
            >
              {serverError}
            </div>
          ) : null}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="cat-title"
              className="text-sm font-semibold text-navy"
            >
              Title
            </label>
            <input
              id="cat-title"
              type="text"
              {...register('title', {
                onChange: (event) => {
                  if (!slugTouched && !editing) {
                    setValue('slug', slugifyTitle(event.target.value), {
                      shouldValidate: true,
                    })
                  }
                },
              })}
              className="min-h-11 rounded-lg border border-navy/25 px-3 py-2 text-sm text-navy"
            />
            {errors.title ? (
              <p className="text-xs text-red-700">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="cat-slug"
              className="text-sm font-semibold text-navy"
            >
              URL Slug
            </label>
            <input
              id="cat-slug"
              type="text"
              {...register('slug', {
                onChange: () => setSlugTouched(true),
              })}
              className="min-h-11 rounded-lg border border-navy/25 px-3 py-2 font-mono text-sm text-navy"
            />
            {errors.slug ? (
              <p className="text-xs text-red-700">{errors.slug.message}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="cat-desc"
              className="text-sm font-semibold text-navy"
            >
              Description
            </label>
            <textarea
              id="cat-desc"
              rows={3}
              {...register('description')}
              className="rounded-lg border border-navy/25 px-3 py-2 text-sm text-navy"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="cat-order"
                className="text-sm font-semibold text-navy"
              >
                Display Order
              </label>
              <input
                id="cat-order"
                type="number"
                min={0}
                {...register('display_order')}
                className="min-h-11 rounded-lg border border-navy/25 px-3 py-2 text-sm text-navy"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-navy">
                <input
                  type="checkbox"
                  {...register('is_active')}
                  className="h-4 w-4 accent-navy"
                />
                <span>Category active on storefront</span>
              </label>
            </div>
          </div>

          {editing && editing.product_count > 0 && !watchedIsActive ? (
            <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Note: {editing.product_count} eBook(s) belong to this category.
              Deactivating it hides those books from public storefront listings
              until reactivated.
            </p>
          ) : null}

          <div className="mt-2 flex justify-end gap-2.5">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={mutation.isPending}
            >
              {mutation.isPending
                ? 'Saving…'
                : editing
                  ? 'Save Category'
                  : 'Create Category'}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  )
}

export function AdminCategoriesPage() {
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<AdminCategory | null>(null)

  const categoriesQuery = useQuery({
    queryKey: ['admin-categories'],
    queryFn: fetchAdminCategories,
  })

  const toggleActiveMutation = useMutation({
    mutationFn: (cat: AdminCategory) =>
      updateAdminCategory(cat.id, { is_active: !cat.is_active }),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['admin-categories'] })
      await queryClient.invalidateQueries({ queryKey: ['public-categories'] })
      await queryClient.invalidateQueries({ queryKey: ['public-products'] })
      showToast({
        tone: 'success',
        title: updated.is_active
          ? 'Category activated'
          : 'Category deactivated',
        description: updated.title,
      })
    },
    onError: (err) => {
      showToast({
        tone: 'error',
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : undefined,
      })
    },
  })

  const categories = categoriesQuery.data ?? []

  return (
    <AdminLayout
      title="Categories"
      breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Categories' }]}
      actions={
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setEditing(null)
            setModalOpen(true)
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Category</span>
        </Button>
      }
    >
      {categoriesQuery.isLoading ? (
        <div className="h-48 animate-pulse rounded-xl border border-navy/10 bg-surface" />
      ) : categoriesQuery.isError ? (
        <div className="rounded-xl border border-red-200 bg-surface p-6">
          <p className="font-semibold text-navy">Unable to load categories.</p>
          <button
            type="button"
            onClick={() => void categoriesQuery.refetch()}
            className="mt-3 inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-ivory"
          >
            Retry
          </button>
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy/25 bg-surface p-10 text-center">
          <h2 className="text-xl text-navy">No categories created yet</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Create categories such as Mental Wellness, Lifestyle, or Personal
            Development before adding eBooks.
          </p>
          <div className="mt-5">
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setEditing(null)
                setModalOpen(true)
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create First Category</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-navy/12 bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-navy/10 bg-ivory text-xs font-semibold tracking-wider text-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Slug</th>
                  <th className="px-4 py-3.5">Order</th>
                  <th className="px-4 py-3.5">eBooks</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-ivory/50">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-navy">{cat.title}</p>
                      {cat.description ? (
                        <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                          {cat.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-ink-muted">
                      {cat.slug}
                    </td>
                    <td className="px-4 py-3.5 text-navy">
                      {cat.display_order}
                    </td>
                    <td className="px-4 py-3.5 text-navy">
                      {cat.product_count}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          cat.is_active
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border-slate-300 bg-slate-100 text-slate-800'
                        }`}
                      >
                        {cat.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(cat)
                            setModalOpen(true)
                          }}
                          className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border border-navy/15 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-ivory"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={toggleActiveMutation.isPending}
                          onClick={() => toggleActiveMutation.mutate(cat)}
                          className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-navy/15 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-ivory disabled:opacity-60"
                        >
                          {cat.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CategoryFormModal
        key={`${modalOpen ? 'open' : 'closed'}-${editing?.id ?? 'new'}`}
        isOpen={modalOpen}
        editing={editing}
        onClose={() => setModalOpen(false)}
      />
    </AdminLayout>
  )
}
