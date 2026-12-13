const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const fetchOptions = { credentials: 'include' };

export const getSettings = () => fetch(`${API_URL}/api/settings`, fetchOptions).then(r => r.json());
export const getSkills = () => fetch(`${API_URL}/api/skills`, fetchOptions).then(r => r.json());
export const getProjects = () => fetch(`${API_URL}/api/projects`, fetchOptions).then(r => r.json());
export const checkAuth = () => fetch(`${API_URL}/api/me`, fetchOptions).then(r => r.ok);
export const login = (email, password) => fetch(`${API_URL}/api/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
  ...fetchOptions
});
export const logout = () => fetch(`${API_URL}/api/logout`, { method: 'POST', ...fetchOptions });
export const getCertifications = () => fetch(`${API_URL}/api/certifications`, fetchOptions).then(r => r.json());
export const getAchievements = () => fetch(`${API_URL}/api/achievements`, fetchOptions).then(r => r.json());
export const getTimeline = () => fetch(`${API_URL}/api/timeline`, fetchOptions).then(r => r.json());
export const getMessages = () => fetch(`${API_URL}/api/messages`, fetchOptions).then(r => r.json());
export const sendMessage = (payload) => fetch(`${API_URL}/api/messages`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
  ...fetchOptions
});