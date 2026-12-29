import { adminFetch } from '../api';
import { API_URL } from './site';

export const TIMELINE_CATEGORY_LIST = [
  {
    value: 'skill',
    label: 'Skill Learned',
    terminalTag: '[SKILL]',
    terminalClass: 'bg-green/15 border-green/40 text-green'
  },
  {
    value: 'certification',
    label: 'Certification',
    terminalTag: '[CERT]',
    terminalClass: 'bg-yellow/15 border-yellow/40 text-yellow'
  },
  {
    value: 'achievement',
    label: 'Achievement',
    terminalTag: '[AWARD]',
    terminalClass: 'bg-accent/15 border-accent/40 text-accent'
  },
  {
    value: 'project',
    label: 'Project',
    terminalTag: '[BUILD]',
    terminalClass: 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]'
  },
  {
    value: 'milestone',
    label: 'Milestone / Note',
    terminalTag: '[LOG]',
    terminalClass: 'bg-surface border-border text-text'
  }
];

const CATEGORY_MAP = Object.fromEntries(TIMELINE_CATEGORY_LIST.map((item) => [item.value, item]));

export function getTimelineCategoryMeta(category) {
  return CATEGORY_MAP[category] || CATEGORY_MAP.milestone;
}

/**
 * Publishes an existing portfolio item (project, achievement, certification, skill) to the Timeline.
 */
export async function publishToTimeline({
  title,
  content,
  category,
  eventDate,
  tags = [],
  existingImageUrl = '',
  linkUrl = ''
}) {
  const formData = new FormData();
  formData.append('title', title);
  formData.append('content', content || title);
  formData.append('category', category);
  if (eventDate) formData.append('event_date', eventDate);
  formData.append('tags', JSON.stringify(tags));
  if (existingImageUrl) formData.append('existing_image_url', existingImageUrl);
  if (linkUrl) formData.append('link_url', linkUrl);
  formData.append('only_once', 'true'); // refuse a second post for the same item

  const res = await adminFetch(`${API_URL}/api/timeline`, {
    method: 'POST',
    body: formData
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, error: data.error };
}
