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
export const getAchievements = () => fetch(`${API_URL}/api/achievements`, fetchOptions).then(readJson);
export const getTimeline = () => fetch(`${API_URL}/api/timeline`, fetchOptions).then(readJson);
export const getMessages = () => adminFetch(`${API_URL}/api/messages`).then(readJson);
export const sendMessage = (payload) => fetch(`${API_URL}/api/messages`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
  ...fetchOptions
});