import { Button } from '../../../shared/ui/Button'
import { Modal } from '../../../shared/ui/Modal'

interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  tone?: 'primary' | 'danger'
  isPending?: boolean
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'primary',
  isPending = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      titleId="confirm-dialog-title"
      descriptionId="confirm-dialog-description"
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-2">
          <h2 id="confirm-dialog-title" className="text-xl text-navy">
            {title}
          </h2>
          <p
            id="confirm-dialog-description"
            className="text-sm leading-relaxed text-ink-muted"
          >
            {description}
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            size="sm"
            disabled={isPending}
            onClick={onClose}
          >
            {cancelLabel}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={isPending}
            onClick={onConfirm}
            className={
              tone === 'danger'
                ? '!border-red-700 !bg-red-700 !text-white hover:!bg-red-800'
                : ''
            }
          >
            {isPending ? 'Working…' : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
