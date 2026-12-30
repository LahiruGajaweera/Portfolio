const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const fetchOptions = { credentials: 'include' };

const readJson = (r) => {
  if (!r.ok) throw new Error(`Request failed with status ${r.status}`);
  return r.json();
};

// For admin requests: a 401 means the session ended, so AdminLayout asks the user to log in again
export const SESSION_EXPIRED_EVENT = 'session-expired';
export const adminFetch = async (url, options = {}) => {
  const res = await fetch(url, { ...options, ...fetchOptions });
  if (res.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  return res;
};

export const getSettings = () => fetch(`${API_URL}/api/settings`, fetchOptions).then(readJson);
export const getSkills = () => fetch(`${API_URL}/api/skills`, fetchOptions).then(readJson);
// Also the skills that nothing uses, which the site does not show
export const getAllSkills = () => adminFetch(`${API_URL}/api/skills/all`).then(readJson);
export const getProjects = () => fetch(`${API_URL}/api/projects`, fetchOptions).then(readJson);
export const checkAuth = () => fetch(`${API_URL}/api/me`, fetchOptions).then(r => r.ok);
export const login = (email, password) => fetch(`${API_URL}/api/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
  ...fetchOptions
});
export const logout = () => fetch(`${API_URL}/api/logout`, { method: 'POST', ...fetchOptions });
export const getCertifications = () => fetch(`${API_URL}/api/certifications`, fetchOptions).then(readJson);
export const getExperiences = () => fetch(`${API_URL}/api/experiences`, fetchOptions).then(readJson);
export const getEducations = () => fetch(`${API_URL}/api/educations`, fetchOptions).then(readJson);
export const getAchievements = () => fetch(`${API_URL}/api/achievements`, fetchOptions).then(readJson);
export const getTimeline = () => fetch(`${API_URL}/api/timeline`, fetchOptions).then(readJson);
export const getMessages = () => adminFetch(`${API_URL}/api/messages`).then(readJson);
export const getRecycleBin = () => adminFetch(`${API_URL}/api/recycle-bin`).then(readJson);
export const getStats = () => adminFetch(`${API_URL}/api/stats`).then(readJson);
// Counts a 'page_view' or 'cv_download'. A failure must never disturb the visitor.
export const countVisit = (event) => fetch(`${API_URL}/api/stats`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ event }),
  keepalive: true,
  ...fetchOptions
}).catch(() => {});
export const sendMessage = (payload) => fetch(`${API_URL}/api/messages`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
  ...fetchOptions
});