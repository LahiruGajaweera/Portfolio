export default function StatusBanner({ status, onDismiss }) {
  if (!status?.text) return null;

  const isSuccess = status.type === 'success';

  return (
    <div
      role="status"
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
}
