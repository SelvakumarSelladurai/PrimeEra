import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  Eye,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from 'lucide-react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import { ApiError } from '../../../shared/api/http'
import { Button } from '../../../shared/ui/Button'
import {
  formatMinorCurrency,
  formatPaiseForInput,
  parseRupeesToPaise,
} from '../../../shared/utils/currency'
import { slugifyTitle } from '../../../shared/utils/slug'
import type { AdminProductDetail } from '../../../types/admin'
import {
  archiveAdminProduct,
  createAdminProduct,
  deletePreviewPdf,
  fetchAdminCategories,
  fetchAdminProduct,
  publishAdminProduct,
  resolveAdminAssetUrl,
  restoreAdminProduct,
  unpublishAdminProduct,
  updateAdminProduct,
  uploadPaidPdf,
  uploadPreviewPdf,
  uploadProductCover,
  type ProductMutationPayload,
} from '../api/adminApi'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { StatusBadge } from '../components/StatusBadge'
import { useToast } from '../components/useToast'
import { AdminLayout } from '../layouts/AdminLayout'
import { FileUploadZone } from './FileUploadZone'

const AUDIENCE_ICON_OPTIONS = [
  { value: 'graduation-cap', label: 'Learner / Student' },
  { value: 'briefcase', label: 'Professional' },
  { value: 'repeat', label: 'Habit Builder' },
  { value: 'sparkles', label: 'Personal Growth' },
  { value: 'target', label: 'Focus & Goals' },
  { value: 'compass', label: 'Life Direction' },
] as const

const productEditorSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Book title is required.')
    .max(200, 'Title must be 200 characters or fewer.'),
  slug: z
    .string()
    .trim()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug may contain lowercase letters, numbers, and single hyphens.',
    )
    .max(120, 'Slug must be 120 characters or fewer.'),
  subtitle: z.string().trim().max(300, 'Max 300 characters.'),
  short_description: z.string().trim().max(500, 'Max 500 characters.'),
  description: z.string().trim().max(8000, 'Max 8000 characters.'),
  category_id: z.string().min(1, 'Please select a category.'),
  author_name: z.string().trim().max(150, 'Max 150 characters.'),
  language: z
    .string()
    .trim()
    .min(1, 'Language is required.')
    .max(60, 'Max 60 characters.'),
  edition: z.string().trim().max(80, 'Max 80 characters.'),
  page_count: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || (/^\d+$/.test(val) && Number(val) > 0),
      'Page count must be a positive whole number.',
    ),
  cover_color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Use a 6-digit hex color such as #101B2D.'),
  price_rupees: z
    .string()
    .trim()
    .refine(
      (val) => parseRupeesToPaise(val) !== null,
      'Enter a valid rupee price greater than zero (up to 2 decimals).',
    ),
  featured: z.boolean(),
  display_order: z
    .string()
    .trim()
    .refine(
      (val) => /^\d+$/.test(val),
      'Display order must be zero or positive integer.',
    ),
  seo_title: z.string().trim().max(160, 'Max 160 characters.'),
  seo_description: z.string().trim().max(320, 'Max 320 characters.'),
  inclusions: z.array(
    z.object({
      value: z.string().trim().max(240, 'Max 240 characters.'),
    }),
  ),
  learning_outcomes: z.array(
    z.object({
      value: z.string().trim().max(240, 'Max 240 characters.'),
    }),
  ),
  target_audience: z.array(
    z.object({
      title: z
        .string()
        .trim()
        .min(1, 'Audience title is required.')
        .max(120, 'Max 120 characters.'),
      description: z
        .string()
        .trim()
        .min(1, 'Audience description is required.')
        .max(400, 'Max 400 characters.'),
      icon: z.string().trim(),
    }),
  ),
  chapters: z.array(
    z.object({
      title: z
        .string()
        .trim()
        .min(1, 'Chapter title is required.')
        .max(200, 'Max 200 characters.'),
      description: z
        .string()
        .trim()
        .min(1, 'Chapter description is required.')
        .max(1000, 'Max 1000 characters.'),
      outcome: z
        .string()
        .trim()
        .min(1, 'Learning outcome is required.')
        .max(500, 'Max 500 characters.'),
    }),
  ),
})

type ProductEditorFormValues = z.infer<typeof productEditorSchema>

function buildDefaultValues(
  product?: AdminProductDetail,
  fallbackCategoryId = '',
): ProductEditorFormValues {
  if (!product) {
    return {
      title: '',
      slug: '',
      subtitle: '',
      short_description: '',
      description: '',
      category_id: fallbackCategoryId,
      author_name: 'PrimeEra Editorial',
      language: 'English',
      edition: 'Digital Edition',
      page_count: '',
      cover_color: '#101B2D',
      price_rupees: '199',
      featured: false,
      display_order: '0',
      seo_title: '',
      seo_description: '',
      inclusions: [{ value: 'Complete digital PDF eBook' }],
      learning_outcomes: [],
      target_audience: [],
      chapters: [],
    }
  }

  return {
    title: product.title,
    slug: product.slug,
    subtitle: product.subtitle,
    short_description: product.short_description,
    description: product.description,
    category_id: product.category_id,
    author_name: product.author_name,
    language: product.language,
    edition: product.edition,
    page_count: product.page_count !== null ? String(product.page_count) : '',
    cover_color: product.cover_color,
    price_rupees: formatPaiseForInput(product.price_minor),
    featured: product.featured,
    display_order: String(product.display_order),
    seo_title: product.seo_title ?? '',
    seo_description: product.seo_description ?? '',
    inclusions: product.inclusions.map((item) => ({ value: item })),
    learning_outcomes: product.learning_outcomes.map((item) => ({
      value: item,
    })),
    target_audience: product.target_audience.map((item) => ({
      title: item.title,
      description: item.description,
      icon: item.icon ?? 'sparkles',
    })),
    chapters: product.chapters.map((chapter) => ({
      title: chapter.title,
      description: chapter.description,
      outcome: chapter.outcome,
    })),
  }
}

function toMutationPayload(
  values: ProductEditorFormValues,
): ProductMutationPayload {
  const priceMinor = parseRupeesToPaise(values.price_rupees)
  if (priceMinor === null) {
    throw new Error('Invalid selling price.')
  }

  return {
    title: values.title.trim(),
    slug: values.slug.trim(),
    subtitle: values.subtitle.trim(),
    short_description: values.short_description.trim(),
    description: values.description.trim(),
    category_id: values.category_id,
    author_name: values.author_name.trim(),
    language: values.language.trim(),
    edition: values.edition.trim(),
    format: 'PDF',
    page_count: values.page_count.trim()
      ? Number.parseInt(values.page_count.trim(), 10)
      : null,
    cover_color: values.cover_color.trim(),
    price_minor: priceMinor,
    currency: 'INR',
    featured: values.featured,
    display_order: Number.parseInt(values.display_order.trim() || '0', 10),
    seo_title: values.seo_title.trim() || null,
    seo_description: values.seo_description.trim() || null,
    inclusions: values.inclusions
      .map((item) => item.value.trim())
      .filter(Boolean),
    learning_outcomes: values.learning_outcomes
      .map((item) => item.value.trim())
      .filter(Boolean),
    target_audience: values.target_audience.map((item) => ({
      title: item.title.trim(),
      description: item.description.trim(),
      icon: item.icon.trim() || null,
    })),
    chapters: values.chapters.map((chapter, index) => ({
      position: index + 1,
      title: chapter.title.trim(),
      description: chapter.description.trim(),
      outcome: chapter.outcome.trim(),
    })),
  }
}

type ConfirmLifecycleAction = 'publish' | 'unpublish' | 'archive' | 'restore'

export function AdminProductEditorPage() {
  const { id } = useParams<{ id: string }>()
  const isEditMode = Boolean(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  const [slugLockedToTitle, setSlugLockedToTitle] = useState(!isEditMode)
  const [confirmAction, setConfirmAction] =
    useState<ConfirmLifecycleAction | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const categoriesQuery = useQuery({
    queryKey: ['admin-categories'],
    queryFn: fetchAdminCategories,
  })

  const productQuery = useQuery({
    queryKey: ['admin-product', id],
    queryFn: () => fetchAdminProduct(id!),
    enabled: isEditMode && Boolean(id),
  })

  const defaultCategoryId =
    categoriesQuery.data?.find((c) => c.is_active)?.id ??
    categoriesQuery.data?.[0]?.id ??
    ''

  const form = useForm<ProductEditorFormValues>({
    resolver: zodResolver(productEditorSchema),
    defaultValues: buildDefaultValues(undefined, defaultCategoryId),
  })

  const {
    fields: chapterFields,
    append: appendChapter,
    remove: removeChapter,
    move: moveChapter,
  } = useFieldArray({ control: form.control, name: 'chapters' })

  const {
    fields: inclusionFields,
    append: appendInclusion,
    remove: removeInclusion,
  } = useFieldArray({ control: form.control, name: 'inclusions' })

  const {
    fields: outcomeFields,
    append: appendOutcome,
    remove: removeOutcome,
  } = useFieldArray({ control: form.control, name: 'learning_outcomes' })

  const {
    fields: audienceFields,
    append: appendAudience,
    remove: removeAudience,
  } = useFieldArray({ control: form.control, name: 'target_audience' })

  useEffect(() => {
    if (isEditMode && productQuery.data) {
      form.reset(buildDefaultValues(productQuery.data))
    } else if (
      !isEditMode &&
      defaultCategoryId &&
      !form.getValues('category_id')
    ) {
      form.setValue('category_id', defaultCategoryId)
    }
  }, [isEditMode, productQuery.data, defaultCategoryId, form])

  const [
    watchedTitle,
    watchedSlug,
    watchedPriceRupees,
    watchedCategoryId,
    watchedDesc,
    watchedShortDesc,
    watchedSeoTitle,
    watchedSeoDesc,
  ] = useWatch({
    control: form.control,
    name: [
      'title',
      'slug',
      'price_rupees',
      'category_id',
      'description',
      'short_description',
      'seo_title',
      'seo_description',
    ],
  })

  useEffect(() => {
    if (!isEditMode && slugLockedToTitle) {
      form.setValue('slug', slugifyTitle(watchedTitle), {
        shouldValidate: watchedTitle.trim().length > 0,
      })
    }
  }, [watchedTitle, isEditMode, slugLockedToTitle, form])

  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (form.formState.isDirty) {
        event.preventDefault()
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [form.formState.isDirty])

  async function refreshProductAndCatalog(productId?: string) {
    await queryClient.invalidateQueries({ queryKey: ['admin-products'] })
    await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
    await queryClient.invalidateQueries({ queryKey: ['admin-categories'] })
    await queryClient.invalidateQueries({ queryKey: ['public-products'] })
    await queryClient.invalidateQueries({ queryKey: ['public-categories'] })
    await queryClient.invalidateQueries({ queryKey: ['public-product'] })
    if (productId) {
      await queryClient.invalidateQueries({
        queryKey: ['admin-product', productId],
      })
    }
  }

  const saveMutation = useMutation({
    mutationFn: async (values: ProductEditorFormValues) => {
      const payload = toMutationPayload(values)
      if (isEditMode && id) {
        return updateAdminProduct(id, payload)
      }
      return createAdminProduct(payload)
    },
    onSuccess: async (saved) => {
      setServerError(null)
      setSlugLockedToTitle(false)
      form.reset(buildDefaultValues(saved))
      await refreshProductAndCatalog(saved.id)
      showToast({
        tone: 'success',
        title: isEditMode ? 'eBook updated' : 'Draft eBook created',
        description: isEditMode
          ? 'All product changes have been saved.'
          : 'You can now upload the cover, paid PDF, and optional preview PDF.',
      })
      if (!isEditMode) {
        navigate(`/admin/products/${saved.id}/edit`, { replace: true })
      }
    },
    onError: (err) => {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Unable to save eBook. Check highlighted fields.'
      setServerError(message)
      showToast({ tone: 'error', title: 'Save failed', description: message })
    },
  })

  const lifecycleMutation = useMutation({
    mutationFn: async (action: ConfirmLifecycleAction) => {
      if (!id) throw new Error('Missing product ID')
      if (action === 'publish') return publishAdminProduct(id)
      if (action === 'unpublish') return unpublishAdminProduct(id)
      if (action === 'archive') return archiveAdminProduct(id)
      return restoreAdminProduct(id)
    },
    onSuccess: async (updated, action) => {
      setConfirmAction(null)
      setServerError(null)
      await refreshProductAndCatalog(updated.id)
      const titles: Record<ConfirmLifecycleAction, string> = {
        publish: 'eBook published',
        unpublish: 'eBook unpublished',
        archive: 'eBook archived',
        restore: 'eBook restored to draft',
      }
      showToast({
        tone: 'success',
        title: titles[action],
        description:
          action === 'publish'
            ? `"${updated.title}" is now visible on the storefront.`
            : `"${updated.title}" status is now ${updated.status}.`,
      })
    },
    onError: (err) => {
      setConfirmAction(null)
      const message =
        err instanceof ApiError ? err.message : 'Status update failed.'
      setServerError(message)
      showToast({ tone: 'error', title: 'Action failed', description: message })
    },
  })

  async function saveFirstThenUploadIfNeeded(
    uploadFn: (
      productId: string,
      onProgress: (pct: number) => void,
    ) => Promise<void>,
    onProgress: (pct: number) => void,
  ) {
    if (!id) {
      throw new Error('Save the eBook draft first before uploading files.')
    }
    await uploadFn(id, onProgress)
    await refreshProductAndCatalog(id)
  }

  async function handleCopyPublicUrl(slug: string) {
    const publicUrl = `${window.location.origin}/books/${slug}`
    try {
      await navigator.clipboard.writeText(publicUrl)
      showToast({
        tone: 'success',
        title: 'Product link copied',
        description: publicUrl,
      })
    } catch {
      showToast({
        tone: 'error',
        title: 'Clipboard blocked',
        description: publicUrl,
      })
    }
  }

  const product = productQuery.data
  const parsedPaise = parseRupeesToPaise(watchedPriceRupees)
  const slugChangedWhilePublished =
    Boolean(product && product.status === 'published') &&
    watchedSlug.trim() !== product?.slug

  if (isEditMode && productQuery.isLoading) {
    return (
      <AdminLayout
        title="Edit eBook"
        breadcrumbs={[
          { label: 'Dashboard', to: '/admin' },
          { label: 'eBooks', to: '/admin/products' },
          { label: 'Loading…' },
        ]}
      >
        <div className="h-64 animate-pulse rounded-2xl border border-navy/10 bg-surface" />
      </AdminLayout>
    )
  }

  if (isEditMode && (productQuery.isError || !product)) {
    return (
      <AdminLayout
        title="eBook Not Found"
        breadcrumbs={[
          { label: 'Dashboard', to: '/admin' },
          { label: 'eBooks', to: '/admin/products' },
          { label: 'Not Found' },
        ]}
      >
        <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center">
          <p className="text-sm font-medium text-red-900">
            This eBook could not be loaded or no longer exists.
          </p>
          <div className="mt-4">
            <Link
              to="/admin/products"
              className="inline-flex min-h-11 items-center rounded-lg border border-navy/25 px-4 py-2 text-sm font-semibold text-navy hover:bg-ivory"
            >
              Back to eBooks
            </Link>
          </div>
        </div>
      </AdminLayout>
    )
  }

  const confirmDialogConfig: Record<
    ConfirmLifecycleAction,
    { title: string; desc: string; label: string; tone: 'primary' | 'danger' }
  > = {
    publish: {
      title: `Publish "${product?.title ?? ''}"?`,
      desc: 'This makes the eBook live on the public storefront and accessible via its public link.',
      label: 'Publish eBook',
      tone: 'primary',
    },
    unpublish: {
      title: `Unpublish "${product?.title ?? ''}"?`,
      desc: 'This removes the eBook from the public storefront and stops new visibility while preserving existing records.',
      label: 'Unpublish',
      tone: 'primary',
    },
    archive: {
      title: `Archive "${product?.title ?? ''}"?`,
      desc: 'Archived eBooks are hidden from the storefront and kept safely for historical records.',
      label: 'Archive eBook',
      tone: 'danger',
    },
    restore: {
      title: `Restore "${product?.title ?? ''}" to draft?`,
      desc: 'The eBook will return to draft status so you can review and publish it again.',
      label: 'Restore Draft',
      tone: 'primary',
    },
  }

  const readinessItems = [
    {
      label: 'Book title provided',
      met: Boolean(watchedTitle.trim()),
    },
    {
      label: 'Valid URL slug',
      met: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(watchedSlug.trim()),
    },
    {
      label: 'Active category selected',
      met: Boolean(watchedCategoryId),
    },
    {
      label: 'Description entered',
      met: Boolean(watchedDesc.trim() || watchedShortDesc.trim()),
    },
    {
      label: 'Valid positive price in INR',
      met: parsedPaise !== null,
    },
    {
      label: 'Cover image uploaded',
      met: Boolean(product?.has_cover),
    },
    {
      label: 'Private complete paid PDF uploaded',
      met: Boolean(product?.has_paid_pdf),
    },
  ]

  const publicCoverPreviewUrl = product?.cover_url
    ? resolveAdminAssetUrl(product.cover_url)
    : null

  return (
    <AdminLayout
      title={isEditMode && product ? `Edit: ${product.title}` : 'New eBook'}
      breadcrumbs={[
        { label: 'Dashboard', to: '/admin' },
        { label: 'eBooks', to: '/admin/products' },
        { label: isEditMode && product ? product.title : 'New eBook' },
      ]}
      actions={
        isEditMode && product ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={product.status} />
            <Link
              to={`/admin/products/${product.id}/preview`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-navy/25 bg-surface px-3.5 py-2 text-xs font-semibold text-navy transition-colors hover:bg-ivory"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              Draft Preview
            </Link>
            {product.status === 'published' && (
              <>
                <button
                  type="button"
                  onClick={() => void handleCopyPublicUrl(product.slug)}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-navy/25 bg-surface px-3.5 py-2 text-xs font-semibold text-navy transition-colors hover:bg-ivory"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy Link
                </button>
                <a
                  href={`/books/${product.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-navy/25 bg-surface px-3.5 py-2 text-xs font-semibold text-navy transition-colors hover:bg-ivory"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Live Page
                </a>
              </>
            )}
          </div>
        ) : undefined
      }
    >
      <form
        onSubmit={form.handleSubmit((vals) => saveMutation.mutate(vals))}
        noValidate
        className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]"
      >
        <div className="flex min-w-0 flex-col gap-6">
          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              {serverError}
            </div>
          )}

          {/* Section A: Basic Information */}
          <section
            aria-labelledby="section-basic-heading"
            className="flex flex-col gap-4 rounded-2xl border border-navy/10 bg-surface p-5 sm:p-6"
          >
            <div>
              <h2
                id="section-basic-heading"
                className="text-lg font-bold text-navy"
              >
                A. Basic Information
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Core editorial metadata displayed on the storefront and product
                landing page.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label
                  htmlFor="product-title"
                  className="text-sm font-medium text-navy"
                >
                  Book Title *
                </label>
                <input
                  id="product-title"
                  type="text"
                  {...form.register('title')}
                  placeholder="e.g. Happy Mind"
                  className="min-h-11 rounded-lg border border-navy/20 bg-ivory px-3.5 text-sm text-navy outline-none focus:border-navy"
                />
                {form.formState.errors.title && (
                  <p className="text-xs font-medium text-red-700">
                    {form.formState.errors.title.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="product-slug"
                    className="text-sm font-medium text-navy"
                  >
                    URL Slug *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextSlug = slugifyTitle(form.getValues('title'))
                      form.setValue('slug', nextSlug, { shouldValidate: true })
                      setSlugLockedToTitle(true)
                    }}
                    className="cursor-pointer text-xs font-medium text-navy underline"
                  >
                    Generate from title
                  </button>
                </div>
                <div className="flex items-center overflow-hidden rounded-lg border border-navy/20 bg-ivory focus-within:border-navy">
                  <span className="border-r border-navy/15 bg-navy/5 px-3 py-2.5 text-xs text-ink-muted">
                    /books/
                  </span>
                  <input
                    id="product-slug"
                    type="text"
                    {...form.register('slug', {
                      onChange: () => setSlugLockedToTitle(false),
                    })}
                    placeholder="happy-mind"
                    className="min-h-11 w-full bg-transparent px-3 text-sm text-navy outline-none"
                  />
                </div>
                {form.formState.errors.slug && (
                  <p className="text-xs font-medium text-red-700">
                    {form.formState.errors.slug.message}
                  </p>
                )}
                {slugChangedWhilePublished && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                      aria-hidden="true"
                    />
                    <span>
                      Warning: Changing the slug of a published eBook changes
                      its live URL and may break previously shared Instagram or
                      WhatsApp links.
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label
                  htmlFor="product-subtitle"
                  className="text-sm font-medium text-navy"
                >
                  Subtitle
                </label>
                <input
                  id="product-subtitle"
                  type="text"
                  {...form.register('subtitle')}
                  placeholder="A concise supporting promise for readers"
                  className="min-h-11 rounded-lg border border-navy/20 bg-ivory px-3.5 text-sm text-navy outline-none focus:border-navy"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="product-category"
                  className="text-sm font-medium text-navy"
                >
                  Category *
                </label>
                <select
                  id="product-category"
                  {...form.register('category_id')}
                  className="min-h-11 rounded-lg border border-navy/20 bg-ivory px-3 text-sm text-navy outline-none focus:border-navy"
                >
                  <option value="">Select category…</option>
                  {(categoriesQuery.data ?? []).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.title}
                      {cat.is_active ? '' : ' (Inactive)'}
                    </option>
                  ))}
                </select>
                {form.formState.errors.category_id && (
                  <p className="text-xs font-medium text-red-700">
                    {form.formState.errors.category_id.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="product-author"
                  className="text-sm font-medium text-navy"
                >
                  Author Name
                </label>
                <input
                  id="product-author"
                  type="text"
                  {...form.register('author_name')}
                  className="min-h-11 rounded-lg border border-navy/20 bg-ivory px-3.5 text-sm text-navy outline-none focus:border-navy"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label
                  htmlFor="product-short-desc"
                  className="text-sm font-medium text-navy"
                >
                  Short Description
                </label>
                <textarea
                  id="product-short-desc"
                  rows={2}
                  {...form.register('short_description')}
                  placeholder="Shown on storefront cards and social previews."
                  className="rounded-lg border border-navy/20 bg-ivory p-3 text-sm text-navy outline-none focus:border-navy"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label
                  htmlFor="product-description"
                  className="text-sm font-medium text-navy"
                >
                  Full Description *
                </label>
                <textarea
                  id="product-description"
                  rows={4}
                  {...form.register('description')}
                  placeholder="Detailed overview of what the reader gains from this eBook."
                  className="rounded-lg border border-navy/20 bg-ivory p-3 text-sm text-navy outline-none focus:border-navy"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="product-language"
                  className="text-sm font-medium text-navy"
                >
                  Language *
                </label>
                <input
                  id="product-language"
                  type="text"
                  {...form.register('language')}
                  className="min-h-11 rounded-lg border border-navy/20 bg-ivory px-3.5 text-sm text-navy outline-none focus:border-navy"
                />
                {form.formState.errors.language && (
                  <p className="text-xs font-medium text-red-700">
                    {form.formState.errors.language.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="product-edition"
                  className="text-sm font-medium text-navy"
                >
                  Edition
                </label>
                <input
                  id="product-edition"
                  type="text"
                  {...form.register('edition')}
                  className="min-h-11 rounded-lg border border-navy/20 bg-ivory px-3.5 text-sm text-navy outline-none focus:border-navy"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="product-page-count"
                  className="text-sm font-medium text-navy"
                >
                  Page Count (optional)
                </label>
                <input
                  id="product-page-count"
                  type="number"
                  min={1}
                  {...form.register('page_count')}
                  placeholder="Leave blank if omitted"
                  className="min-h-11 rounded-lg border border-navy/20 bg-ivory px-3.5 text-sm text-navy outline-none focus:border-navy"
                />
                {form.formState.errors.page_count && (
                  <p className="text-xs font-medium text-red-700">
                    {form.formState.errors.page_count.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="product-cover-color"
                  className="text-sm font-medium text-navy"
                >
                  Fallback Cover Tone
                </label>
                <input
                  id="product-cover-color"
                  type="text"
                  {...form.register('cover_color')}
                  className="min-h-11 rounded-lg border border-navy/20 bg-ivory px-3.5 font-mono text-sm text-navy outline-none focus:border-navy"
                />
                {form.formState.errors.cover_color && (
                  <p className="text-xs font-medium text-red-700">
                    {form.formState.errors.cover_color.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="product-display-order"
                  className="text-sm font-medium text-navy"
                >
                  Display Order
                </label>
                <input
                  id="product-display-order"
                  type="number"
                  min={0}
                  {...form.register('display_order')}
                  className="min-h-11 rounded-lg border border-navy/20 bg-ivory px-3.5 text-sm text-navy outline-none focus:border-navy"
                />
              </div>

              <div className="flex items-end pb-1">
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-navy">
                  <input
                    type="checkbox"
                    {...form.register('featured')}
                    className="h-4 w-4 rounded border-navy/30 accent-navy"
                  />
                  Feature this eBook on the storefront
                </label>
              </div>
            </div>
          </section>

          {/* Section B: Pricing */}
          <section
            aria-labelledby="section-pricing-heading"
            className="flex flex-col gap-4 rounded-2xl border border-navy/10 bg-surface p-5 sm:p-6"
          >
            <div>
              <h2
                id="section-pricing-heading"
                className="text-lg font-bold text-navy"
              >
                B. Pricing
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Enter the price in Indian Rupees. Stored accurately in integer
                paise on the server.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="product-price"
                  className="text-sm font-medium text-navy"
                >
                  Selling Price (INR) *
                </label>
                <div className="flex items-center overflow-hidden rounded-lg border border-navy/20 bg-ivory focus-within:border-navy">
                  <span className="border-r border-navy/15 bg-navy/5 px-3 py-2.5 text-sm font-semibold text-navy">
                    ₹
                  </span>
                  <input
                    id="product-price"
                    type="text"
                    inputMode="decimal"
                    {...form.register('price_rupees')}
                    placeholder="199"
                    className="min-h-11 w-full bg-transparent px-3 text-sm text-navy outline-none"
                  />
                </div>
                {form.formState.errors.price_rupees && (
                  <p className="text-xs font-medium text-red-700">
                    {form.formState.errors.price_rupees.message}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-navy/10 bg-ivory p-3">
                <p className="text-xs font-medium text-ink-muted">
                  Customer Price Preview
                </p>
                <p className="mt-1 font-display text-lg font-bold text-navy">
                  {parsedPaise !== null
                    ? formatMinorCurrency(parsedPaise, 'INR')
                    : 'Invalid price'}
                </p>
                <p className="text-[11px] text-ink-muted">
                  {parsedPaise !== null
                    ? `${parsedPaise.toLocaleString('en-IN')} paise stored`
                    : 'Enter a valid amount'}
                </p>
              </div>

              <div className="rounded-xl border border-navy/10 bg-ivory p-3">
                <p className="text-xs font-medium text-ink-muted">
                  Format & Currency
                </p>
                <p className="mt-1 text-sm font-semibold text-navy">
                  Digital PDF · INR
                </p>
                <p className="text-[11px] text-ink-muted">
                  Single-edition digital purchase
                </p>
              </div>
            </div>
          </section>

          {/* Sections C, D, E: File Uploads */}
          <section
            aria-labelledby="section-files-heading"
            className="flex flex-col gap-4 rounded-2xl border border-navy/10 bg-surface p-5 sm:p-6"
          >
            <div>
              <h2
                id="section-files-heading"
                className="text-lg font-bold text-navy"
              >
                C–E. Cover Image, Paid PDF & Free Preview PDF
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Portrait cover art (recommended 2:3 ratio, e.g. 800×1200 px) is
                optimized automatically. Paid PDFs remain strictly private.
              </p>
            </div>

            <div className="grid gap-4">
              <FileUploadZone
                kind="cover"
                title="C. Cover Image"
                accept="image/jpeg,image/png,image/webp"
                maxSizeLabel="JPEG, PNG, or WebP · max 5 MB"
                helperText="Recommended portrait ratio 2:3 for sharp bookstore cards."
                disabled={!isEditMode}
                disabledReason="Save this eBook as a draft first to enable cover and PDF uploads."
                currentFile={product?.cover_file ?? null}
                coverPreviewUrl={publicCoverPreviewUrl}
                onUpload={async (file, onProgress) => {
                  await saveFirstThenUploadIfNeeded(async (pid, cb) => {
                    await uploadProductCover(pid, file, cb)
                  }, onProgress)
                  showToast({
                    tone: 'success',
                    title: 'Cover image uploaded',
                  })
                }}
              />

              <FileUploadZone
                kind="paid_pdf"
                title="D. Complete Paid PDF"
                accept="application/pdf,.pdf"
                maxSizeLabel="PDF only · max 100 MB"
                helperText="Private paid eBook — delivered only after verified payment."
                warningText="Never publicly exposed. Stored strictly in private object storage."
                disabled={!isEditMode}
                disabledReason="Save this eBook as a draft first to enable PDF upload."
                currentFile={product?.paid_pdf_file ?? null}
                onUpload={async (file, onProgress) => {
                  await saveFirstThenUploadIfNeeded(async (pid, cb) => {
                    await uploadPaidPdf(pid, file, cb)
                  }, onProgress)
                  showToast({
                    tone: 'success',
                    title: 'Complete paid PDF uploaded',
                  })
                }}
              />

              <FileUploadZone
                kind="preview"
                title="E. Free Preview PDF (Optional)"
                accept="application/pdf,.pdf"
                maxSizeLabel="PDF only · max 20 MB"
                helperText="Public sample pages shown inside the Free Preview reader."
                warningText="Upload sample pages only. Uploading a PDF identical to the complete paid PDF will be rejected automatically."
                disabled={!isEditMode}
                disabledReason="Save this eBook as a draft first to enable preview upload."
                currentFile={product?.preview_pdf_file ?? null}
                onUpload={async (file, onProgress) => {
                  await saveFirstThenUploadIfNeeded(async (pid, cb) => {
                    await uploadPreviewPdf(pid, file, cb)
                  }, onProgress)
                  showToast({
                    tone: 'success',
                    title: 'Free preview PDF uploaded',
                  })
                }}
                onRemove={
                  product?.preview_pdf_file && id
                    ? async () => {
                        await deletePreviewPdf(id)
                        await refreshProductAndCatalog(id)
                        showToast({
                          tone: 'info',
                          title: 'Free preview removed',
                        })
                      }
                    : undefined
                }
              />
            </div>
          </section>

          {/* Section F: Chapters */}
          <section
            aria-labelledby="section-chapters-heading"
            className="flex flex-col gap-4 rounded-2xl border border-navy/10 bg-surface p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="section-chapters-heading"
                  className="text-lg font-bold text-navy"
                >
                  F. Chapters ({chapterFields.length})
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Add as many chapters as your book has. Leave empty to hide the
                  chapters section publicly.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  appendChapter({ title: '', description: '', outcome: '' })
                }
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Chapter
              </Button>
            </div>

            {chapterFields.length === 0 ? (
              <p className="rounded-xl border border-dashed border-navy/20 p-5 text-center text-xs text-ink-muted">
                No chapters added yet. Click &ldquo;Add Chapter&rdquo; to
                outline what readers will learn.
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {chapterFields.map((field, index) => (
                  <div
                    key={field.id}
                    className="flex flex-col gap-3 rounded-xl border border-navy/15 bg-ivory/60 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-navy">
                        Chapter {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveChapter(index, index - 1)}
                          aria-label={`Move chapter ${index + 1} up`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-navy/15 bg-surface text-navy hover:bg-ivory disabled:opacity-40"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === chapterFields.length - 1}
                          onClick={() => moveChapter(index, index + 1)}
                          aria-label={`Move chapter ${index + 1} down`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-navy/15 bg-surface text-navy hover:bg-ivory disabled:opacity-40"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeChapter(index)}
                          aria-label={`Remove chapter ${index + 1}`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-surface text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor={`chapter-title-${index}`}
                        className="text-xs font-medium text-navy"
                      >
                        Chapter Title *
                      </label>
                      <input
                        id={`chapter-title-${index}`}
                        type="text"
                        {...form.register(`chapters.${index}.title`)}
                        className="min-h-10 rounded-lg border border-navy/20 bg-surface px-3 text-sm text-navy outline-none focus:border-navy"
                      />
                      {form.formState.errors.chapters?.[index]?.title && (
                        <p className="text-xs font-medium text-red-700">
                          {
                            form.formState.errors.chapters[index]?.title
                              ?.message
                          }
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor={`chapter-desc-${index}`}
                        className="text-xs font-medium text-navy"
                      >
                        Chapter Description *
                      </label>
                      <textarea
                        id={`chapter-desc-${index}`}
                        rows={2}
                        {...form.register(`chapters.${index}.description`)}
                        className="rounded-lg border border-navy/20 bg-surface p-2.5 text-sm text-navy outline-none focus:border-navy"
                      />
                      {form.formState.errors.chapters?.[index]?.description && (
                        <p className="text-xs font-medium text-red-700">
                          {
                            form.formState.errors.chapters[index]?.description
                              ?.message
                          }
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor={`chapter-outcome-${index}`}
                        className="text-xs font-medium text-navy"
                      >
                        Key Learning Outcome *
                      </label>
                      <input
                        id={`chapter-outcome-${index}`}
                        type="text"
                        {...form.register(`chapters.${index}.outcome`)}
                        className="min-h-10 rounded-lg border border-navy/20 bg-surface px-3 text-sm text-navy outline-none focus:border-navy"
                      />
                      {form.formState.errors.chapters?.[index]?.outcome && (
                        <p className="text-xs font-medium text-red-700">
                          {
                            form.formState.errors.chapters[index]?.outcome
                              ?.message
                          }
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section G: Product Inclusions & Learning Outcomes */}
          <section
            aria-labelledby="section-inclusions-heading"
            className="flex flex-col gap-5 rounded-2xl border border-navy/10 bg-surface p-5 sm:p-6"
          >
            <h2
              id="section-inclusions-heading"
              className="text-lg font-bold text-navy"
            >
              G. Product Inclusions & Learning Outcomes
            </h2>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-navy">
                  What&rsquo;s Included
                </h3>
                <button
                  type="button"
                  onClick={() => appendInclusion({ value: '' })}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-navy/20 px-3 py-1.5 text-xs font-semibold text-navy hover:bg-ivory"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Inclusion
                </button>
              </div>
              {inclusionFields.map((field, index) => (
                <div key={field.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label={`Inclusion ${index + 1}`}
                    {...form.register(`inclusions.${index}.value`)}
                    placeholder="e.g. Complete digital PDF eBook"
                    className="min-h-10 flex-1 rounded-lg border border-navy/20 bg-ivory px-3 text-sm text-navy outline-none focus:border-navy"
                  />
                  <button
                    type="button"
                    onClick={() => removeInclusion(index)}
                    aria-label={`Remove inclusion ${index + 1}`}
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3 border-t border-navy/10 pt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-navy">
                  Overall Learning Outcomes
                </h3>
                <button
                  type="button"
                  onClick={() => appendOutcome({ value: '' })}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-navy/20 px-3 py-1.5 text-xs font-semibold text-navy hover:bg-ivory"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Outcome
                </button>
              </div>
              {outcomeFields.map((field, index) => (
                <div key={field.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label={`Learning outcome ${index + 1}`}
                    {...form.register(`learning_outcomes.${index}.value`)}
                    placeholder="e.g. Build a practical daily planning loop"
                    className="min-h-10 flex-1 rounded-lg border border-navy/20 bg-ivory px-3 text-sm text-navy outline-none focus:border-navy"
                  />
                  <button
                    type="button"
                    onClick={() => removeOutcome(index)}
                    aria-label={`Remove learning outcome ${index + 1}`}
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Section H: Target Audience */}
          <section
            aria-labelledby="section-audience-heading"
            className="flex flex-col gap-4 rounded-2xl border border-navy/10 bg-surface p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="section-audience-heading"
                  className="text-lg font-bold text-navy"
                >
                  H. Target Audience
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Explain who this book helps most. Hidden automatically if left
                  empty.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  appendAudience({
                    title: '',
                    description: '',
                    icon: 'sparkles',
                  })
                }
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Reader Group
              </Button>
            </div>

            {audienceFields.map((field, index) => (
              <div
                key={field.id}
                className="flex flex-col gap-3 rounded-xl border border-navy/15 bg-ivory/60 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-navy">
                    Audience Card {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAudience(index)}
                    aria-label={`Remove audience card ${index + 1}`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-surface text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    aria-label={`Audience ${index + 1} title`}
                    {...form.register(`target_audience.${index}.title`)}
                    placeholder="Reader group title"
                    className="min-h-10 rounded-lg border border-navy/20 bg-surface px-3 text-sm text-navy outline-none focus:border-navy"
                  />
                  <select
                    aria-label={`Audience ${index + 1} icon`}
                    {...form.register(`target_audience.${index}.icon`)}
                    className="min-h-10 rounded-lg border border-navy/20 bg-surface px-3 text-sm text-navy outline-none focus:border-navy"
                  >
                    {AUDIENCE_ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  aria-label={`Audience ${index + 1} description`}
                  {...form.register(`target_audience.${index}.description`)}
                  placeholder="How this book helps this group"
                  className="rounded-lg border border-navy/20 bg-surface p-2.5 text-sm text-navy outline-none focus:border-navy"
                />
              </div>
            ))}
          </section>

          {/* Section I: SEO Information */}
          <section
            aria-labelledby="section-seo-heading"
            className="flex flex-col gap-4 rounded-2xl border border-navy/10 bg-surface p-5 sm:p-6"
          >
            <div>
              <h2
                id="section-seo-heading"
                className="text-lg font-bold text-navy"
              >
                I. SEO & Social Sharing Preview
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Optional custom metadata for search engines and
                Instagram/WhatsApp link previews. Draft books are never indexed.
              </p>
            </div>

            <div className="grid gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="product-seo-title"
                  className="text-sm font-medium text-navy"
                >
                  SEO Title
                </label>
                <input
                  id="product-seo-title"
                  type="text"
                  {...form.register('seo_title')}
                  placeholder={
                    watchedTitle || 'Defaults to book title | PrimeEra'
                  }
                  className="min-h-11 rounded-lg border border-navy/20 bg-ivory px-3.5 text-sm text-navy outline-none focus:border-navy"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="product-seo-desc"
                  className="text-sm font-medium text-navy"
                >
                  Meta Description
                </label>
                <textarea
                  id="product-seo-desc"
                  rows={2}
                  {...form.register('seo_description')}
                  placeholder={
                    watchedShortDesc || 'Defaults to short description'
                  }
                  className="rounded-lg border border-navy/20 bg-ivory p-3 text-sm text-navy outline-none focus:border-navy"
                />
              </div>

              <div className="overflow-hidden rounded-xl border border-navy/15 bg-ivory p-4">
                <p className="text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  Social Card Preview
                </p>
                <div className="mt-2 flex items-center gap-3">
                  {publicCoverPreviewUrl && (
                    <img
                      src={publicCoverPreviewUrl}
                      alt=""
                      className="h-16 w-12 shrink-0 rounded border border-navy/15 object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs text-ink-muted">
                      /books/{watchedSlug || 'your-book-slug'}
                    </p>
                    <p className="truncate text-sm font-semibold text-navy">
                      {watchedSeoTitle ||
                        watchedTitle ||
                        'PrimeEra Digital eBook'}
                    </p>
                    <p className="line-clamp-2 text-xs text-ink-muted">
                      {watchedSeoDesc ||
                        watchedShortDesc ||
                        'Book overview description will appear here.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Section J: Sticky Publishing Controls Sidebar */}
        <aside className="flex flex-col gap-5 xl:sticky xl:top-20 xl:self-start">
          <div className="flex flex-col gap-4 rounded-2xl border border-navy/12 bg-surface p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-navy">
                J. Publishing Controls
              </h2>
              {product ? (
                <StatusBadge status={product.status} />
              ) : (
                <StatusBadge status="draft" />
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Button
                type="submit"
                variant="primary"
                fullWidth
                disabled={saveMutation.isPending}
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {saveMutation.isPending
                  ? 'Saving…'
                  : isEditMode
                    ? 'Save Changes'
                    : 'Save Draft'}
              </Button>

              {isEditMode && product && (
                <>
                  {product.status === 'draft' && (
                    <Button
                      variant="gold"
                      fullWidth
                      disabled={
                        !product.can_publish ||
                        form.formState.isDirty ||
                        lifecycleMutation.isPending
                      }
                      onClick={() => setConfirmAction('publish')}
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Publish eBook
                    </Button>
                  )}

                  {product.status === 'published' && (
                    <Button
                      variant="secondary"
                      fullWidth
                      disabled={lifecycleMutation.isPending}
                      onClick={() => setConfirmAction('unpublish')}
                    >
                      Unpublish to Draft
                    </Button>
                  )}

                  {product.status !== 'archived' ? (
                    <Button
                      variant="ghost"
                      fullWidth
                      disabled={lifecycleMutation.isPending}
                      onClick={() => setConfirmAction('archive')}
                      className="text-red-700 hover:bg-red-50"
                    >
                      <Archive className="h-4 w-4" aria-hidden="true" />
                      Archive eBook
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      fullWidth
                      disabled={lifecycleMutation.isPending}
                      onClick={() => setConfirmAction('restore')}
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Restore to Draft
                    </Button>
                  )}
                </>
              )}
            </div>

            {form.formState.isDirty && isEditMode && (
              <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                Save your unsaved changes before publishing.
              </p>
            )}

            <div className="border-t border-navy/10 pt-4">
              <h3 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                Publishing Requirements
              </h3>
              <ul className="mt-3 flex flex-col gap-2">
                {readinessItems.map((req) => (
                  <li
                    key={req.label}
                    className="flex items-start gap-2 text-xs text-navy"
                  >
                    {req.met ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
                        aria-hidden="true"
                      />
                    )}
                    <span className={req.met ? 'text-navy' : 'text-ink-muted'}>
                      {req.label}
                    </span>
                  </li>
                ))}
              </ul>

              {product && product.missing_requirements.length > 0 && (
                <p className="mt-3 text-xs text-amber-900">
                  Missing to publish: {product.missing_requirements.join(', ')}.
                </p>
              )}
            </div>
          </div>
        </aside>
      </form>

      {confirmAction && (
        <ConfirmDialog
          isOpen
          title={confirmDialogConfig[confirmAction].title}
          description={confirmDialogConfig[confirmAction].desc}
          confirmLabel={confirmDialogConfig[confirmAction].label}
          tone={confirmDialogConfig[confirmAction].tone}
          isPending={lifecycleMutation.isPending}
          onConfirm={() => lifecycleMutation.mutate(confirmAction)}
          onClose={() => setConfirmAction(null)}
        />
      )}
    </AdminLayout>
  )
}
