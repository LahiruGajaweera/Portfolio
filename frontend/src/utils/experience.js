export const EMPLOYMENT_TYPES = ['Internship', 'Full-time', 'Part-time', 'Contract', 'Freelance', 'Trainee', 'Volunteer'];
export const WORK_MODES = ['On-site', 'Hybrid', 'Remote'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The current month as "YYYY-MM", the format used for all position dates. */
export function thisMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

const formatMonth = (value) => {
  const [year, month] = value.split('-');
  return [MONTHS[Number(month) - 1], year].filter(Boolean).join(' ');
};

/** "Jan 2025 - Present"; a position without an end is still held. */
export function formatPeriod(start, end) {
  return `${formatMonth(start)} – ${end ? formatMonth(end) : 'Present'}`;
}

/** "1 yr 3 mos". Counts the first and the last month, as LinkedIn does. */
export function formatDuration(start, end) {
  const toNumber = (value) => {
    const [year, month] = value.split('-').map(Number);
    return year * 12 + month;
  };
  const total = toNumber(end || thisMonth()) - toNumber(start) + 1;
  if (total < 1) return ''; // starts in the future
  const years = Math.floor(total / 12);
  const months = total % 12;
  return [
    years > 0 && `${years} ${years === 1 ? 'yr' : 'yrs'}`,
    months > 0 && `${months} ${months === 1 ? 'mo' : 'mos'}`
  ]
    .filter(Boolean)
    .join(' ');
}

/** The educations still being followed: no end date yet, or one that is not over. */
export function getCurrentEducations(educations) {
  const month = thisMonth();
  return educations.filter((item) => item.start_month <= month && (!item.end_month || item.end_month >= month));
}

/** "BSc (Hons), Information Technology"; empty when neither is known. */
export function getStudyName(education) {
  return [education.degree, education.field_of_study].filter(Boolean).join(', ');
}

/** The whole stay at a company, from the first start to the last end. */
export function getCompanyPeriod(positions) {
  const start = positions.map((p) => p.start).sort()[0];
  const end = positions.some((p) => !p.end) ? null : positions.map((p) => p.end).sort().at(-1);
  return { start, end };
}
