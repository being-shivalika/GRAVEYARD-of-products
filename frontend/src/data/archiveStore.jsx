import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { makeClientId, normalizeProjectStatus } from '../types/constants';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const apiUrl = (path) => `${API_BASE}${path}`;

const TOKEN_KEY = 'graveyard_session_token';

const DEFAULT_SETTINGS = {
  archiveTitle: 'Graveyard',
  ownerLabel: 'Engineering Career Radar',
  sidebarCollapsed: false,
};

const DEFAULT_VIEW_PREFS = {
  companies: 'table',
  projects: 'table',
  jobs: 'table',
  opportunities: 'table',
  learning: 'table',
};

function emptyWorkspace() {
  return {
    companies: [],
    projects: [],
    jobs: [],
    opportunities: [],
    skills: [],
    skillCategories: [],
    ideas: [],
    learningLogs: [],
    activities: [],
  };
}

function loadUserViewPrefs(userId) {
  if (!userId) return { ...DEFAULT_VIEW_PREFS };
  try {
    const raw = localStorage.getItem(`graveyard_view_prefs_${userId}`);
    if (raw) return { ...DEFAULT_VIEW_PREFS, ...JSON.parse(raw) };
  } catch {}
  return { ...DEFAULT_VIEW_PREFS };
}

const ArchiveContext = createContext(null);

export function ArchiveProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [storageMode, setStorageMode] = useState('mongodb'); // 'mongodb' | 'offline'
  const [serverError, setServerError] = useState('');
  const [data, setData] = useState(emptyWorkspace);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [viewPrefs, setViewPrefs] = useState(DEFAULT_VIEW_PREFS);
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [quickAddState, setQuickAddState] = useState({ open: false, type: 'project' });
  const [peekRecord, setPeekRecord] = useState(null);

  const serverOnline = useRef(false);

  const pushToast = useCallback((message, tone = 'info') => {
    const id = makeClientId('toast');
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);

  const confirm = useCallback((options) => {
    return new Promise((resolve) => {
      setConfirmState({
        title: options.title || 'Confirm',
        message: options.message || 'Are you sure?',
        confirmLabel: options.confirmLabel || 'Confirm',
        tone: options.tone || 'danger',
        resolve: (ok) => {
          setConfirmState(null);
          resolve(ok);
        },
      });
    });
  }, []);

  const openQuickAdd = useCallback((type = 'project') => setQuickAddState({ open: true, type }), []);
  const closeQuickAdd = useCallback(() => setQuickAddState((p) => ({ ...p, open: false })), []);

  const saveViewPref = useCallback(
    (section, view) => {
      setViewPrefs((prev) => {
        const next = { ...prev, [section]: view };
        if (user?._id) {
          try {
            localStorage.setItem(`graveyard_view_prefs_${user._id}`, JSON.stringify(next));
          } catch {}
        }
        return next;
      });
    },
    [user]
  );

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user]);

  const applyWorkspace = useCallback((payload) => {
    setData({
      companies: Array.isArray(payload?.companies) ? payload.companies : [],
      projects: (Array.isArray(payload?.projects) ? payload.projects : []).map((p) => ({
        ...p,
        status: normalizeProjectStatus(p.status),
        priority: p.priority || 'Medium',
      })),
      jobs: (Array.isArray(payload?.jobs) ? payload.jobs : []).map((j) => ({
        ...j,
        priority: j.priority || 'Medium',
        prepSections: j.prepSections || {},
      })),
      opportunities: (Array.isArray(payload?.opportunities) ? payload.opportunities : []).map((o) => ({
        ...o,
        priority: o.priority || 'Medium',
      })),
      skills: Array.isArray(payload?.skills) ? payload.skills : [],
      skillCategories: Array.isArray(payload?.skillCategories) ? payload.skillCategories : [],
      ideas: Array.isArray(payload?.ideas) ? payload.ideas : [],
      learningLogs: Array.isArray(payload?.learningLogs) ? payload.learningLogs : [],
      activities: Array.isArray(payload?.activities) ? payload.activities : [],
    });
  }, []);

  const applyUserSession = useCallback(
    (nextUser, workspacePayload) => {
      setUser(nextUser);
      setSettings({ ...DEFAULT_SETTINGS, ...(nextUser?.settings || {}) });
      setViewPrefs(loadUserViewPrefs(nextUser?._id));
      applyWorkspace(workspacePayload || emptyWorkspace());
    },
    [applyWorkspace]
  );

  const clearSessionState = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setData(emptyWorkspace());
    setSettings(DEFAULT_SETTINGS);
    setViewPrefs(DEFAULT_VIEW_PREFS);
    setPeekRecord(null);
    setCommandOpen(false);
  }, []);

  const authHeaders = useCallback(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const refreshWorkspace = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    const res = await fetch(apiUrl('/api/archive'), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      clearSessionState();
      return;
    }
    if (res.ok) {
      const payload = await res.json();
      applyUserSession(payload.user, payload);
    }
  }, [applyUserSession, clearSessionState]);

  // Probe backend & restore authenticated session from MongoDB
  const checkServerAndBoot = useCallback(async () => {
    setServerError('');
    try {
      const healthRes = await fetch(apiUrl('/api/health'), { signal: AbortSignal.timeout(4000) });
      const health = await healthRes.json().catch(() => ({}));
      if (!healthRes.ok || !health.dbConnected) {
        serverOnline.current = false;
        setStorageMode('offline');
        setServerError(health.status === 'degraded' ? 'Database is disconnected.' : 'Backend API unavailable.');
        setAuthReady(true);
        return;
      }

      serverOnline.current = true;
      setStorageMode('mongodb');
      const token = localStorage.getItem(TOKEN_KEY);
      if (token) {
        const res = await fetch(apiUrl('/api/archive'), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const payload = await res.json();
          applyUserSession(payload.user, payload);
        } else {
          clearSessionState();
        }
      } else {
        clearSessionState();
      }
    } catch {
      serverOnline.current = false;
      setStorageMode('offline');
      setServerError('Cannot reach backend server. Ensure the API server is running and VITE_API_BASE_URL is configured.');
    } finally {
      setAuthReady(true);
    }
  }, [applyUserSession, clearSessionState]);

  useEffect(() => {
    checkServerAndBoot();
  }, [checkServerAndBoot]);

  // ===== API REQUEST HELPER =====
  const apiRequest = useCallback(
    async (path, method = 'GET', body) => {
      const res = await fetch(apiUrl(path), {
        method,
        headers: {
          ...authHeaders(),
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });

      if (res.status === 401) {
        clearSessionState();
        pushToast('Session expired. Please sign in again.', 'error');
        throw new Error('Session expired. Please sign in again.');
      }

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(payload.message || 'Request failed');
        err.details = payload.errors;
        throw err;
      }
      return payload;
    },
    [authHeaders, clearSessionState, pushToast]
  );

  // ===== AUTH METHODS =====
  const register = useCallback(
    async ({ name, email, password }) => {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = name.trim();
      if (cleanName.length < 2) throw new Error('Name must be at least 2 characters.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error('Enter a valid email address.');
      if (password.length < 8) throw new Error('Password must be at least 8 characters.');

      const res = await fetch(apiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: cleanName, email: cleanEmail, password }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.message || 'Registration failed.');

      serverOnline.current = true;
      setStorageMode('mongodb');
      localStorage.setItem(TOKEN_KEY, out.token);

      // Load fresh empty workspace strictly for this new user
      const archRes = await fetch(apiUrl('/api/archive'), {
        headers: { Authorization: `Bearer ${out.token}` },
      });
      const workspace = archRes.ok ? await archRes.json() : emptyWorkspace();
      applyUserSession(out.user, workspace);
      pushToast('Account created — your workspace is ready', 'success');
      return out.user;
    },
    [applyUserSession, pushToast]
  );

  const login = useCallback(
    async ({ email, password }) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) throw new Error('Email and password are required.');

      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.message || 'Invalid email or password.');

      serverOnline.current = true;
      setStorageMode('mongodb');
      localStorage.setItem(TOKEN_KEY, out.token);

      const archRes = await fetch(apiUrl('/api/archive'), {
        headers: { Authorization: `Bearer ${out.token}` },
      });
      if (!archRes.ok) {
        clearSessionState();
        throw new Error('Failed to load your workspace.');
      }
      const workspace = await archRes.json();
      applyUserSession(out.user, workspace);
      pushToast(`Welcome back, ${out.user.name}`, 'success');
      return out.user;
    },
    [applyUserSession, clearSessionState, pushToast]
  );

  const logout = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      try {
        await fetch(apiUrl('/api/auth/logout'), {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {}
    }
    clearSessionState();
    pushToast('Signed out', 'info');
  }, [clearSessionState, pushToast]);

  const updateProfile = useCallback(
    async (patch) => {
      if (!user) return;
      const out = await apiRequest('/api/auth/me', 'PATCH', patch);
      setUser(out.user);
      setSettings({ ...DEFAULT_SETTINGS, ...(out.user?.settings || {}) });
      pushToast('Profile saved', 'success');
    },
    [user, apiRequest, pushToast]
  );

  const updateSettings = useCallback(
    async (patch) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      if (!user) return;
      try {
        const out = await apiRequest('/api/auth/me', 'PATCH', { settings: next });
        setUser(out.user);
        setSettings({ ...DEFAULT_SETTINGS, ...(out.user?.settings || {}) });
      } catch (err) {
        pushToast(err.message || 'Failed to save settings', 'error');
      }
    },
    [settings, user, apiRequest, pushToast]
  );

  // ===== CRUD HELPERS (STRICTLY BACKED BY MONGODB) =====
  const createRecord = useCallback(
    async (collection, payload, label) => {
      try {
        const saved = await apiRequest(`/api/${collection}`, 'POST', payload);
        setData((prev) => ({ ...prev, [collection]: [saved, ...prev[collection]] }));
        apiRequest('/api/activities', 'GET')
          .then((acts) => setData((prev) => ({ ...prev, activities: acts })))
          .catch(() => {});
        pushToast(`${label} created`, 'success');
        return saved;
      } catch (err) {
        pushToast(err.message || `Failed to create ${label.toLowerCase()}`, 'error');
        throw err;
      }
    },
    [apiRequest, pushToast]
  );

  const updateRecord = useCallback(
    async (collection, id, patch, label) => {
      try {
        const updated = await apiRequest(`/api/${collection}/${encodeURIComponent(id)}`, 'PATCH', patch);
        setData((prev) => ({
          ...prev,
          [collection]: prev[collection].map((item) => (item._id === id ? updated : item)),
        }));
        apiRequest('/api/activities', 'GET')
          .then((acts) => setData((prev) => ({ ...prev, activities: acts })))
          .catch(() => {});
        return updated;
      } catch (err) {
        pushToast(err.message || `Failed to update ${label.toLowerCase()}`, 'error');
        throw err;
      }
    },
    [apiRequest, pushToast]
  );

  const deleteRecord = useCallback(
    async (collection, id, label) => {
      try {
        await apiRequest(`/api/${collection}/${encodeURIComponent(id)}`, 'DELETE');
        setData((prev) => ({
          ...prev,
          [collection]: prev[collection].filter((x) => x._id !== id),
        }));
        setPeekRecord((prev) => (prev?.id === id ? null : prev));
        apiRequest('/api/activities', 'GET')
          .then((acts) => setData((prev) => ({ ...prev, activities: acts })))
          .catch(() => {});
        pushToast(`${label} deleted`, 'info');
      } catch (err) {
        pushToast(err.message || `Failed to delete ${label.toLowerCase()}`, 'error');
        throw err;
      }
    },
    [apiRequest, pushToast]
  );

  const addCompany = useCallback((c) => createRecord('companies', c, 'Company'), [createRecord]);
  const updateCompany = useCallback((id, patch) => updateRecord('companies', id, patch, 'Company'), [updateRecord]);
  const deleteCompany = useCallback((id) => deleteRecord('companies', id, 'Company'), [deleteRecord]);

  const addProject = useCallback((p) => createRecord('projects', p, 'Project'), [createRecord]);
  const updateProject = useCallback((id, patch) => updateRecord('projects', id, patch, 'Project'), [updateRecord]);
  const deleteProject = useCallback((id) => deleteRecord('projects', id, 'Project'), [deleteRecord]);

  const addJob = useCallback((j) => createRecord('jobs', j, 'Application'), [createRecord]);
  const updateJob = useCallback((id, patch) => updateRecord('jobs', id, patch, 'Application'), [updateRecord]);
  const deleteJob = useCallback((id) => deleteRecord('jobs', id, 'Application'), [deleteRecord]);

  const addOpportunity = useCallback((o) => createRecord('opportunities', o, 'Opportunity'), [createRecord]);
  const updateOpportunity = useCallback((id, patch) => updateRecord('opportunities', id, patch, 'Opportunity'), [updateRecord]);
  const deleteOpportunity = useCallback((id) => deleteRecord('opportunities', id, 'Opportunity'), [deleteRecord]);

  const addLearningLog = useCallback((l) => createRecord('learningLogs', l, 'Learning Record'), [createRecord]);
  const updateLearningLog = useCallback((id, patch) => updateRecord('learningLogs', id, patch, 'Learning Record'), [updateRecord]);
  const deleteLearningLog = useCallback((id) => deleteRecord('learningLogs', id, 'Learning Record'), [deleteRecord]);

  const addSkill = useCallback(
    async (payload) => {
      const cleanName = (payload.name || '').trim();
      if (!cleanName) return null;
      const existing = data.skills.find((s) => s.name.toLowerCase() === cleanName.toLowerCase());
      if (existing) return existing;
      const cat = (payload.category || 'General').trim();
      if (cat && !data.skillCategories.some((c) => c.toLowerCase() === cat.toLowerCase())) {
        const cats = await apiRequest('/api/skill-categories', 'POST', { name: cat }).catch(() => null);
        if (Array.isArray(cats)) setData((prev) => ({ ...prev, skillCategories: cats }));
      }
      return createRecord(
        'skills',
        {
          name: cleanName,
          category: cat,
          proficiency: payload.proficiency || 'Learning',
          notes: payload.notes || '',
          resources: payload.resources || [],
        },
        'Skill'
      );
    },
    [data.skills, data.skillCategories, apiRequest, createRecord]
  );

  const updateSkill = useCallback((id, patch) => updateRecord('skills', id, patch, 'Skill'), [updateRecord]);
  const deleteSkill = useCallback((id) => deleteRecord('skills', id, 'Skill'), [deleteRecord]);

  const addSkillCategory = useCallback(
    async (catName) => {
      const clean = (catName || '').trim();
      if (!clean) return;
      try {
        const cats = await apiRequest('/api/skill-categories', 'POST', { name: clean });
        setData((prev) => ({ ...prev, skillCategories: cats }));
        pushToast(`Category "${clean}" added`, 'success');
      } catch (err) {
        pushToast(err.message || 'Failed to add category', 'error');
      }
    },
    [apiRequest, pushToast]
  );

  const deleteSkillCategory = useCallback(
    async (catName) => {
      try {
        const cats = await apiRequest(`/api/skill-categories/${encodeURIComponent(catName)}`, 'DELETE');
        setData((prev) => ({ ...prev, skillCategories: cats }));
      } catch (err) {
        pushToast(err.message || 'Failed to delete category', 'error');
      }
    },
    [apiRequest, pushToast]
  );

  const addIdea = useCallback((i) => createRecord('ideas', i, 'Idea'), [createRecord]);
  const updateIdea = useCallback((id, patch) => updateRecord('ideas', id, patch, 'Idea'), [updateRecord]);
  const deleteIdea = useCallback((id) => deleteRecord('ideas', id, 'Idea'), [deleteRecord]);

  // ===== BACKUP / EXPORT / IMPORT =====
  const exportArchive = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/archive/export'), { headers: authHeaders() });
      if (res.status === 401) {
        clearSessionState();
        throw new Error('Session expired. Please sign in again.');
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Export failed.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `graveyard-workspace-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast('Personal workspace backup exported', 'success');
    } catch (err) {
      pushToast(err.message || 'Export failed', 'error');
    }
  }, [authHeaders, clearSessionState, pushToast]);

  const importArchive = useCallback(
    async (payload) => {
      const result = await apiRequest('/api/archive/import', 'POST', payload);
      applyWorkspace(result);
      pushToast(result.message || 'Workspace imported', 'success');
      return result;
    },
    [apiRequest, applyWorkspace, pushToast]
  );

  // Explicit, user-initiated optional sample template loader (never called automatically)
  const loadSampleTemplate = useCallback(async () => {
    const result = await apiRequest('/api/archive/load-sample', 'POST', {});
    applyWorkspace(result);
    pushToast(result.message || 'Optional sample template loaded', 'success');
    return result;
  }, [apiRequest, applyWorkspace, pushToast]);

  const value = {
    user,
    authReady,
    storageMode,
    serverError,
    retryConnection: checkServerAndBoot,
    refreshWorkspace,
    register,
    login,
    logout,
    updateProfile,
    ...data,
    settings,
    updateSettings,
    viewPrefs,
    saveViewPref,
    toasts,
    confirmState,
    commandOpen,
    setCommandOpen,
    quickAddState,
    openQuickAdd,
    closeQuickAdd,
    peekRecord,
    setPeekRecord,
    pushToast,
    confirm,
    addCompany,
    updateCompany,
    deleteCompany,
    addProject,
    updateProject,
    deleteProject,
    addJob,
    updateJob,
    deleteJob,
    addOpportunity,
    updateOpportunity,
    deleteOpportunity,
    addLearningLog,
    updateLearningLog,
    deleteLearningLog,
    addSkill,
    updateSkill,
    deleteSkill,
    addSkillCategory,
    deleteSkillCategory,
    addIdea,
    updateIdea,
    deleteIdea,
    exportArchive,
    importArchive,
    loadSampleTemplate,
    resetToDemo: loadSampleTemplate, // backwards-compatible alias
  };

  return <ArchiveContext.Provider value={value}>{children}</ArchiveContext.Provider>;
}

export function useArchive() {
  const ctx = useContext(ArchiveContext);
  if (!ctx) throw new Error('useArchive must be used inside ArchiveProvider');
  return ctx;
}
