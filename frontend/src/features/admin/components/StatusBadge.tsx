import type { ProductStatus } from '../../../types/admin'

const STATUS_STYLES: Record<ProductStatus, string> = {
  published: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  draft: 'border-amber-300 bg-amber-50 text-amber-900',
  archived: 'border-slate-300 bg-slate-100 text-slate-800',
}

const STATUS_LABELS: Record<ProductStatus, string> = {
  published: 'Published',
  draft: 'Draft',
  archived: 'Archived',
}

export function StatusBadge({ status }: { status: ProductStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  )
}
