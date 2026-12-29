import { useEffect, useRef } from 'react';
import StatusBanner from './StatusBanner';

export default function AdminModal({
  open,
  title,
  subtitle,
  status,
  onClose,
  maxWidth = 'max-w-2xl',
  children
}) {
  const hasChanges = useRef(false);

  useEffect(() => {
    if (open) hasChanges.current = false;
  }, [open]);

  // Used by Esc, ✕ and the backdrop. The form's own Cancel button closes without asking.
  const requestClose = () => {
    if (hasChanges.current && !window.confirm('Discard your unsaved changes?')) return;
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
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
