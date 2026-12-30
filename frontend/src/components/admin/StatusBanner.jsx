import { useEffect } from 'react';

const SUCCESS_SECONDS = 5;

/**
 * Page messages (with onDismiss) float in the corner, so they are seen wherever the page is scrolled.
 * Inside a form dialog the message is part of the dialog.
 */
export default function StatusBanner({ status, onDismiss }) {
  // Errors stay until they are dismissed
  useEffect(() => {
    if (!onDismiss || !status?.text || status.type !== 'success') return;
    const timer = setTimeout(onDismiss, SUCCESS_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [status]);

  if (!status?.text) return null;

  const isSuccess = status.type === 'success';

  const banner = (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={`flex items-center justify-between gap-3 text-xs px-4 py-3 rounded-lg border ${
        isSuccess
          ? 'bg-green/10 border-green/40 text-green'
          : 'bg-red/10 border-red/40 text-red'
      }`}
    >
      <span>
        {isSuccess ? '✓ ' : '✗ '}
        {status.text}
      </span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss status message"
          className="opacity-70 hover:opacity-100 font-bold"
        >
          ×
        </button>
      )}
    </div>
  );

  if (!onDismiss) return banner;
  return (
    <div className="fixed z-[55] bottom-4 sm:bottom-6 inset-x-4 sm:left-auto sm:right-6 sm:max-w-md bg-card rounded-lg shadow-2xl">
      {banner}
    </div>
  );
}
