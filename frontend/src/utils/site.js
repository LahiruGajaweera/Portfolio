export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

/**
 * Returns true when a URL is non-empty and not a placeholder '#'.
 */
export function hasValidUrl(url) {
  return Boolean(typeof url === 'string' && url.trim() && url.trim() !== '#');
}

/**
 * Resolves uploaded relative '/uploads/...' paths against API_URL while preserving external URLs.
 */
export function resolveMediaUrl(url) {
  if (!hasValidUrl(url)) return '';
  const trimmed = url.trim();
  return trimmed.startsWith('/') ? `${API_URL}${trimmed}` : trimmed;
}

/**
 * Updates document title and meta description from site settings.
 */
export function applySiteMeta(settings, pagePrefix) {
  if (!settings) return;
  const baseTitle = settings.site_title || `${settings.owner_name || 'Portfolio'} — Software Developer`;
  document.title = pagePrefix ? `${pagePrefix} — ${baseTitle}` : baseTitle;

  if (settings.meta_description) {
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', settings.meta_description);
  }
}

/**
 * Formats an ISO/SQL timestamp cleanly for display.
 */
export function formatDate(dateStr) {
  if (!dateStr) return 'Undated';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}
