// Online, the API serves this site itself, so its address is the same and stays empty here
export const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8000' : '');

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
  // A date without a time would be read as UTC and can show as the previous day
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
  return new Date(isDateOnly ? `${dateStr}T00:00` : dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Converts a date value to the local YYYY-MM-DD string that date inputs need.
 */
export function toDateInput(value) {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Groups skills by category, keeping their order: { Backend: [skill, ...] }.
 */
export function groupSkills(skills) {
  return skills.reduce((groups, skill) => {
    (groups[skill.category] ??= []).push(skill);
    return groups;
  }, {});
}

export const SKILL_CATEGORIES = ['Languages', 'Frontend', 'Backend', 'Database', 'Tools', 'DevOps', 'Soft Skills', 'Other'];

/**
 * The technologies of a project (which are also skills), then its other tags.
 */
export function getProjectTags(project) {
  const technologies = project.technologies || [];
  const others = (project.tags || []).filter((tag) => !technologies.some((name) => isSameTag(name, tag)));
  return [...technologies, ...others];
}

/**
 * "React, Node.js" -> ['React', 'Node.js']
 */
export function splitTags(text) {
  return text.split(',').map((tag) => tag.trim()).filter(Boolean);
}

/**
 * Compares tag names loosely, so "Node.js" matches "NodeJS". Keeps + and # so C, C++ and C# differ.
 */
export function isSameTag(a, b) {
  const simplify = (tag) => String(tag).toLowerCase().replace(/[^\p{L}\p{M}\p{N}+#]/gu, '');
  return simplify(a) === simplify(b);
}
