import { API_URL } from './site';

export const TIMELINE_CATEGORY_LIST = [
  {
    value: 'skill',
    label: 'Skill Learned',
    terminalTag: '[SKILL]',
    terminalClass: 'bg-green/15 border-green/40 text-green',
    brutalistTag: 'SKILL',
    brutalistClass: 'bg-[#4ADE80] text-black'
  },
  {
    value: 'certification',
    label: 'Certification',
    terminalTag: '[CERT]',
    terminalClass: 'bg-yellow/15 border-yellow/40 text-yellow',
    brutalistTag: 'CERT',
    brutalistClass: 'bg-[#FACC15] text-black'
  },
  {
    value: 'achievement',
    label: 'Achievement',
    terminalTag: '[AWARD]',
    terminalClass: 'bg-accent/15 border-accent/40 text-accent',
    brutalistTag: 'AWARD',
    brutalistClass: 'bg-[#F97316] text-black'
  },
  {
    value: 'project',
    label: 'Project',
    terminalTag: '[BUILD]',
    terminalClass: 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]',
    brutalistTag: 'BUILD',
    brutalistClass: 'bg-[#2563EB] text-white'
  },
  {
    value: 'milestone',
    label: 'Milestone / Note',
    terminalTag: '[LOG]',
    terminalClass: 'bg-surface border-border text-text',
    brutalistTag: 'LOG',
    brutalistClass: 'bg-black text-white'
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

  const res = await fetch(`${API_URL}/api/timeline`, {
    method: 'POST',
    credentials: 'include',
    body: formData
  });
  return res;
}
