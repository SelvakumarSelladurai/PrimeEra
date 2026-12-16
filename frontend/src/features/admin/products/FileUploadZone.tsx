import { useId, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  ImageIcon,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react'
import type { ProductFileMeta } from '../../../types/admin'

interface FileUploadZoneProps {
  kind: 'cover' | 'paid_pdf' | 'preview'
  title: string
  accept: string
  maxSizeLabel: string
  helperText: string
  warningText?: string
  disabled?: boolean
  disabledReason?: string
  currentFile: ProductFileMeta | null
  coverPreviewUrl?: string | null
  onUpload: (file: File, onProgress: (pct: number) => void) => Promise<void>
  onRemove?: () => Promise<void>
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(2)} MB`
}

export function FileUploadZone({
  kind,
  title,
  accept,
  maxSizeLabel,
  helperText,
  warningText,
  disabled = false,
  disabledReason,
  currentFile,
  coverPreviewUrl,
  onUpload,
  onRemove,
}: FileUploadZoneProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [lastFailedFile, setLastFailedFile] = useState<File | null>(null)
  const [removing, setRemoving] = useState(false)

  async function processFile(file: File) {
    if (disabled || progress !== null) return
    setErrorMsg(null)
    setLastFailedFile(null)
    setProgress(0)
    try {
      await onUpload(file, (pct) => setProgress(pct))
      setProgress(null)
    } catch (err) {
      setProgress(null)
      setLastFailedFile(file)
      setErrorMsg(
        err instanceof Error ? err.message : 'Upload failed. Please retry.',
      )
    }
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) {
      void processFile(file)
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragOver(false)
    if (disabled) return
    const file = e.dataTransfer.files?.[0]
    if (file) {
      void processFile(file)
    }
  }

  async function handleRemoveClick() {
    if (!onRemove || removing) return
    setRemoving(true)
    setErrorMsg(null)
    try {
      await onRemove()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove file.')
    } finally {
      setRemoving(false)
    }
  }

  const isUploading = progress !== null

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-navy/12 bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-navy">{title}</h3>
          <p className="mt-0.5 text-xs text-ink-muted">
            {helperText} ({maxSizeLabel})
          </p>
        </div>
        {currentFile ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Uploaded (v{currentFile.version})
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full border border-navy/15 bg-ivory px-2.5 py-0.5 text-xs font-medium text-ink-muted">
            Not uploaded
          </span>
        )}
      </div>

      {warningText && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-950">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span>{warningText}</span>
        </div>
      )}

      {disabled && disabledReason && (
        <p className="rounded-lg border border-navy/10 bg-ivory px-3 py-2 text-xs text-ink-muted">
          {disabledReason}
        </p>
      )}

      {currentFile && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy/10 bg-ivory/70 p-3">
          <div className="flex min-w-0 items-center gap-3">
            {kind === 'cover' && coverPreviewUrl ? (
              <img
                src={coverPreviewUrl}
                alt="Uploaded book cover preview"
                className="h-16 w-12 shrink-0 rounded-md border border-navy/15 object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-navy/15 bg-surface text-navy">
                {kind === 'cover' ? (
                  <ImageIcon className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <FileText className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-navy">
                {currentFile.original_filename}
              </p>
              <p className="text-xs text-ink-muted">
                {formatBytes(currentFile.size_bytes)} · {currentFile.mime_type}
              </p>
            </div>
          </div>
          {onRemove && (
            <button
              type="button"
              disabled={disabled || isUploading || removing}
              onClick={() => void handleRemoveClick()}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-surface px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {removing ? 'Removing…' : 'Remove'}
            </button>
          )}
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
          disabled
            ? 'border-navy/10 bg-ivory/50 opacity-60'
            : dragOver
              ? 'border-gold bg-gold/10'
              : 'border-navy/20 bg-ivory/40 hover:border-navy/40'
        }`}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          disabled={disabled || isUploading}
          onChange={handleFileInput}
          className="sr-only"
        />

        {isUploading ? (
          <div className="flex w-full max-w-xs flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-medium text-navy">
              <span>Uploading…</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-navy/10">
              <div
                className="h-full rounded-full bg-navy transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <Upload className="h-5 w-5 text-ink-muted" aria-hidden="true" />
            <p className="text-xs text-ink-muted">
              Drag and drop your file here, or
            </p>
            <label
              htmlFor={inputId}
              className={`inline-flex min-h-10 items-center justify-center rounded-lg border border-navy/25 bg-surface px-4 py-2 text-xs font-semibold text-navy transition-colors ${
                disabled
                  ? 'cursor-not-allowed'
                  : 'cursor-pointer hover:border-navy/50 hover:bg-ivory'
              }`}
            >
              {currentFile ? 'Replace file' : 'Browse file'}
            </label>
          </>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900"
        >
          <span>{errorMsg}</span>
          {lastFailedFile && (
            <button
              type="button"
              onClick={() => void processFile(lastFailedFile)}
              className="inline-flex cursor-pointer items-center gap-1 font-semibold underline"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          )}
        </div>
      )}
    </div>
  )
}
