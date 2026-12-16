import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink, Loader2 } from 'lucide-react'
import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { Button } from '../../../shared/ui/Button'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

interface PdfPreviewReaderProps {
  url: string
  title: string
}

interface LoadedDocState {
  url: string
  doc: pdfjsLib.PDFDocumentProxy | null
  numPages: number
  error: string | null
}

function PdfPreviewInner({ url, title }: PdfPreviewReaderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [docState, setDocState] = useState<LoadedDocState | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [renderedPage, setRenderedPage] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    const loadingTask = pdfjsLib.getDocument({
      url,
      withCredentials: true,
    })

    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          void doc.cleanup()
          return
        }
        setDocState({ url, doc, numPages: doc.numPages, error: null })
      })
      .catch(() => {
        if (!cancelled) {
          setDocState({
            url,
            doc: null,
            numPages: 0,
            error: 'Unable to load the sample PDF in the inline viewer.',
          })
        }
      })

    return () => {
      cancelled = true
      void loadingTask.destroy()
    }
  }, [url])

  const activeDoc = docState?.url === url ? docState.doc : null
  const numPages = docState?.url === url ? docState.numPages : 0
  const docError = docState?.url === url ? docState.error : null
  const isLoadingDoc = docState?.url !== url

  useEffect(() => {
    if (!activeDoc || !canvasRef.current) return
    let cancelled = false
    let renderTask: pdfjsLib.RenderTask | null = null

    activeDoc
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled || !canvasRef.current) return
        const baseViewport = page.getViewport({ scale: 1 })
        const containerWidth = containerRef.current?.clientWidth ?? 640
        const targetWidth = Math.max(260, Math.min(680, containerWidth - 24))
        const scale = targetWidth / baseViewport.width
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const viewport = page.getViewport({ scale: scale * dpr })

        const canvas = canvasRef.current
        const context = canvas.getContext('2d')
        if (!context) return

        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        canvas.style.width = `${Math.floor(viewport.width / dpr)}px`
        canvas.style.height = `${Math.floor(viewport.height / dpr)}px`

        renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport,
        })
        return renderTask.promise
      })
      .then(() => {
        if (!cancelled) {
          setRenderedPage(pageNumber)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRenderedPage(pageNumber)
        }
      })

    return () => {
      cancelled = true
      renderTask?.cancel()
    }
  }, [activeDoc, pageNumber])

  useEffect(() => {
    if (numPages <= 1) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        setPageNumber((prev) => Math.min(prev + 1, numPages))
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setPageNumber((prev) => Math.max(prev - 1, 1))
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [numPages])

  if (isLoadingDoc) {
    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center gap-3 p-8 text-center">
        <Loader2
          className="h-6 w-6 animate-spin text-navy"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-ink-muted">
          Loading sample preview PDF…
        </p>
      </div>
    )
  }

  if (docError || !activeDoc) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="max-w-md text-sm leading-relaxed text-ink-muted">
          {docError ?? 'Preview PDF unavailable.'}
        </p>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-navy/25 bg-ivory px-4 py-2 text-sm font-semibold text-navy hover:bg-surface"
        >
          <span>Open sample PDF in new tab</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    )
  }

  const isRenderingPage = renderedPage !== pageNumber

  return (
    <div className="flex flex-col">
      <div
        ref={containerRef}
        className="relative flex min-h-[360px] flex-col items-center justify-center bg-ivory/60 px-3 py-5 sm:px-6"
      >
        {isRenderingPage ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-ivory/60">
            <Loader2
              className="h-5 w-5 animate-spin text-navy"
              aria-hidden="true"
            />
          </div>
        ) : null}
        <canvas
          ref={canvasRef}
          aria-label={`${title} sample PDF page ${pageNumber} of ${numPages}`}
          className="max-w-full rounded border border-navy/15 bg-surface shadow-md"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 bg-ivory px-5 py-4 sm:px-7">
        <Button
          variant="secondary"
          size="sm"
          disabled={pageNumber <= 1}
          onClick={() => setPageNumber((prev) => Math.max(prev - 1, 1))}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Previous</span>
        </Button>

        <span
          role="status"
          aria-live="polite"
          className="text-xs font-semibold tracking-wider text-navy uppercase sm:text-sm"
        >
          Page {pageNumber} of {numPages}
        </span>

        <Button
          variant="primary"
          size="sm"
          disabled={pageNumber >= numPages}
          onClick={() => setPageNumber((prev) => Math.min(prev + 1, numPages))}
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

export function PdfPreviewReader({ url, title }: PdfPreviewReaderProps) {
  return <PdfPreviewInner key={url} url={url} title={title} />
}
