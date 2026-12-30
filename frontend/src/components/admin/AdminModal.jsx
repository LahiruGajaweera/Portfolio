import { useEffect, useRef } from 'react';
import { useConfirm } from './ConfirmDialog';
import StatusBanner from './StatusBanner';

export default function AdminModal({
  open,
  title,
  subtitle,
  status,
  onClose,
  maxWidth = 'max-w-2xl',
  changed = false, // for changes that are not typed, such as removing an image
  children
}) {
  const confirm = useConfirm();
  const hasChanges = useRef(false);

  useEffect(() => {
    if (open) hasChanges.current = false;
  }, [open]);

  // Used by Esc, ✕ and the backdrop. The form's own Cancel button closes without asking.
  const requestClose = async () => {
    const isSafe =
      !(hasChanges.current || changed) ||
      (await confirm({
        title: 'Discard your changes?',
        text: 'What you changed in this form has not been saved.',
        action: 'Discard'
      }));
    if (!isSafe) return;
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); // or the same key press would also close the question it opens
      requestClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, changed]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault(); // keeps the focus in the dialog that may open
        requestClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onChange={() => {
          hasChanges.current = true;
        }}
        className={`w-full ${maxWidth} bg-card border border-border rounded-xl shadow-2xl max-h-[90vh] overflow-y-auto`}
      >
        <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm px-6 py-4 border-b border-border space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-green">{title}</h3>
              {subtitle && <p className="text-[11px] text-muted mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={requestClose}
              aria-label="Close modal"
              className="px-2.5 py-1 rounded border border-border text-xs text-muted hover:text-text hover:border-accent transition-colors"
            >
              ✕
            </button>
          </div>
          <StatusBanner status={status} />
        </div>
        {children}
      </div>
    </div>
  );
}
