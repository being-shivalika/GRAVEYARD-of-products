// Relative /api uses the same-origin proxy (Vercel rewrite in prod, Vite proxy in dev)
// so HttpOnly refresh cookies are strictly first-party.
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const apiUrl = (path) => `${API_BASE}${path}`;

// Short-lived access token kept strictly in memory (never localStorage)
let memoryAccessToken = null;

export const getApiBaseUrl = () => API_BASE;
export const getAuthToken = () => memoryAccessToken;
export const setAuthToken = (token) => { memoryAccessToken = token || null; };
export const removeAuthToken = () => { memoryAccessToken = null; };

const authHeaders = () => {
  return memoryAccessToken ? { Authorization: `Bearer ${memoryAccessToken}` } : {};
};

async function parseJson(res, fallbackMsg) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || fallbackMsg);
  return data;
}

export const loginUser = async (email, password, rememberMe = true) => {
  const res = await fetch(apiUrl('/api/auth/login'), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, rememberMe }),
  });
  const data = await parseJson(res, 'Login failed');
  if (data.token) setAuthToken(data.token);
  return data;
};

export const loginAdmin = loginUser;

// Projects
export const fetchProjects = async (filters = {}) => {
  const query = new URLSearchParams(filters).toString();
  const res = await fetch(apiUrl(`/api/projects${query ? `?${query}` : ''}`), {
    credentials: 'include',
    headers: authHeaders(),
  });
  return parseJson(res, 'Failed to fetch projects');
};

export const fetchProjectBySlug = async (slug) => {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(slug)}`), {
    credentials: 'include',
    headers: authHeaders(),
  });
  return parseJson(res, 'Project not found');
};

export const createProject = async (projectData) => {
  const res = await fetch(apiUrl('/api/projects'), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(projectData),
  });
  return parseJson(res, 'Failed to create project');
};

export const updateProject = async (id, projectData) => {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(id)}`), {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(projectData),
  });
  return parseJson(res, 'Failed to update project');
};

export const archiveProject = async (id) => {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(id)}/archive`), {
    method: 'PATCH',
    credentials: 'include',
    headers: authHeaders(),
  });
  return parseJson(res, 'Failed to archive project');
};

export const deleteProject = async (id) => {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(id)}`), {
    method: 'DELETE',
    credentials: 'include',
    headers: authHeaders(),
  });
  return parseJson(res, 'Failed to delete project');
};

// Ideas
export const fetchIdeas = async () => {
  const res = await fetch(apiUrl('/api/ideas'), {
    credentials: 'include',
    headers: authHeaders(),
  });
  return parseJson(res, 'Failed to fetch ideas');
};

export const fetchIdeaBySlug = async (slug) => {
  const res = await fetch(apiUrl(`/api/ideas/${encodeURIComponent(slug)}`), {
    credentials: 'include',
    headers: authHeaders(),
  });
  return parseJson(res, 'Idea not found');
};
