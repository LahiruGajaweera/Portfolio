import { useEffect } from 'react';

export default function AdminModal({
  open,
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-2xl',
  children
}) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidth} bg-card border border-border rounded-xl shadow-2xl max-h-[90vh] overflow-y-auto`}
      >
        <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm flex items-center justify-between gap-3 px-6 py-4 border-b border-border">
          <div>
            <h3 className="text-lg font-bold text-green">{title}</h3>
            {subtitle && <p className="text-[11px] text-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="px-2.5 py-1 rounded border border-border text-xs text-muted hover:text-text hover:border-accent transition-colors"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
