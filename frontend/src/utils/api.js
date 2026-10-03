export const loginAdmin = async (email, password) => {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Login failed');
  return data;
};

export const getAuthToken = () => localStorage.getItem('afterlife_token');
export const setAuthToken = (token) => localStorage.setItem('afterlife_token', token);
export const removeAuthToken = () => localStorage.removeItem('afterlife_token');

const authHeaders = () => {
  const token = getAuthToken();
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

// Projects
export const fetchProjects = async (filters = {}) => {
  const query = new URLSearchParams(filters).toString();
  const res = await fetch(`/api/projects?${query}`);
  return res.json();
};

export const fetchProjectBySlug = async (slug) => {
  const res = await fetch(`/api/projects/${slug}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Project not found');
  return data;
};

export const createProject = async (projectData) => {
  const res = await fetch('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(projectData)
  });
  if (!res.ok) throw new Error('Failed to create project');
  return res.json();
};

export const updateProject = async (id, projectData) => {
  const res = await fetch(`/api/projects/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(projectData)
  });
  if (!res.ok) throw new Error('Failed to update project');
  return res.json();
};

export const archiveProject = async (id) => {
  const res = await fetch(`/api/projects/${id}/archive`, {
    method: 'PATCH',
    headers: authHeaders()
  });
  if (!res.ok) throw new Error('Failed to archive project');
  return res.json();
};

export const deleteProject = async (id) => {
  const res = await fetch(`/api/projects/${id}`, {
    method: 'DELETE',
    headers: authHeaders()
  });
  if (!res.ok) throw new Error('Failed to delete project');
  return res.json();
};

// Ideas
export const fetchIdeas = async () => {
  const res = await fetch('/api/ideas');
  return res.json();
};

export const fetchIdeaBySlug = async (slug) => {
  const res = await fetch(`/api/ideas/${slug}`);
  if (!res.ok) throw new Error('Idea not found');
  return res.json();
};
