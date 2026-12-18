export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const LIMITS = {
  ID_MAX: 128,
  NAME_MAX: 120,
  ORG_NAME_MAX: 140,
  TITLE_MAX: 160,
  HEADLINE_MAX: 160,
  SHORT_DESC_MAX: 320,
  FULL_DESC_MAX: 4000,
  BIO_MAX: 1500,
  MENTOR_BIO_MAX: 2000,
  ORG_DESC_MAX: 2500,
  MESSAGE_MAX: 2500,
  NOTES_MAX: 1500,
  REASON_MAX: 160,
  URL_MAX: 600,
  COUNTRY_MAX: 80,
  LOCATION_MAX: 120,
  INDUSTRY_MAX: 100,
  COMPENSATION_MAX: 120,
  DEADLINE_MAX: 40,
  DURATION_MAX: 80,
  SUMMARY_MAX: 500,
};

export function clampStr(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function clampStringArray(items, maxItems = 20, maxItemLen = 120) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => clampStr(String(item || ''), maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function isValidSafeUrl(url) {
  if (!url) return true;
  const trimmed = String(url).trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeId(id) {
  const cleaned = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, LIMITS.ID_MAX);
  return cleaned || 'record_' + Date.now();
}

export const OPPORTUNITY_CATEGORIES = [
  'Job',
  'Internship',
  'Apprenticeship',
  'Mentorship Programme',
  'Volunteering',
  'Project-Based Experience',
];

export const ORG_TYPES = [
  'Private Company',
  'Startup',
  'NGO',
  'Educational Institution',
  'Government Institution',
  'Professional Organisation',
  'Other',
];

export const EXPERIENCE_LEVELS = [
  'Student / Entry',
  'Graduate',
  'Associate',
  'Intermediate',
  'All Levels',
];

export const WORK_ARRANGEMENTS = ['Remote', 'Hybrid', 'Onsite'];

export const APPLICATION_STATUSES = [
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'interview', label: 'Interview' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

export const TASK_STATUSES = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'revision_requested', label: 'Revision Requested' },
  { value: 'completed', label: 'Completed' },
];

export const INDUSTRIES = [
  'Software & Cloud Engineering',
  'Product & UX Design',
  'Marketing & Growth',
  'Finance & Accounting',
  'Social Impact & NGO',
  'Data & Research',
  'Operations & Supply Chain',
  'Education & Training',
];
