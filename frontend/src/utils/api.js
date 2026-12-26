const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const apiUrl = (path) => `${API_BASE}${path}`;

const TOKEN_KEY = 'graveyard_session_token';

export const getApiBaseUrl = () => API_BASE;
export const getAuthToken = () => localStorage.getItem(TOKEN_KEY);
export const setAuthToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const removeAuthToken = () => localStorage.removeItem(TOKEN_KEY);

const authHeaders = () => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

async function parseJson(res, fallbackMsg) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || fallbackMsg);
  return data;
}

export const loginUser = async (email, password) => {
  const res = await fetch(apiUrl('/api/auth/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return parseJson(res, 'Login failed');
};

export const loginAdmin = loginUser;

// Projects
export const fetchProjects = async (filters = {}) => {
  const query = new URLSearchParams(filters).toString();
  const res = await fetch(apiUrl(`/api/projects${query ? `?${query}` : ''}`), {
    headers: authHeaders(),
  });
  return parseJson(res, 'Failed to fetch projects');
};

export const fetchProjectBySlug = async (slug) => {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(slug)}`), {
    headers: authHeaders(),
  });
  return parseJson(res, 'Project not found');
};

export const createProject = async (projectData) => {
  const res = await fetch(apiUrl('/api/projects'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(projectData),
  });
  return parseJson(res, 'Failed to create project');
};

export const updateProject = async (id, projectData) => {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(id)}`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(projectData),
  });
  return parseJson(res, 'Failed to update project');
};

export const archiveProject = async (id) => {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(id)}/archive`), {
    method: 'PATCH',
    headers: authHeaders(),
  });
  return parseJson(res, 'Failed to archive project');
};

export const deleteProject = async (id) => {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(id)}`), {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return parseJson(res, 'Failed to delete project');
};

// Ideas
export const fetchIdeas = async () => {
  const res = await fetch(apiUrl('/api/ideas'), { headers: authHeaders() });
  return parseJson(res, 'Failed to fetch ideas');
};

export const fetchIdeaBySlug = async (slug) => {
  const res = await fetch(apiUrl(`/api/ideas/${encodeURIComponent(slug)}`), {
    headers: authHeaders(),
  });
  return parseJson(res, 'Idea not found');
};
