import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { makeClientId, normalizeProjectStatus } from '../types/constants';
import { clearServiceWorkerCaches } from '../utils/registerSW';
import { setAuthToken as setApiMemoryToken, removeAuthToken as clearApiMemoryToken } from '../utils/api';
import { DEFAULT_APPEARANCE } from '../utils/theme';

// Relative /api uses the same-origin proxy (Vercel rewrite in prod, Vite proxy in dev)
// so HttpOnly refresh cookies are first-party and never blocked as third-party cookies.
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const apiUrl = (path) => `${API_BASE}${path}`;

const LEGACY_TOKEN_KEYS = ['graveyard_session_token', 'afterlife_token'];

const DEFAULT_SETTINGS = {
  archiveTitle: 'Graveyard',
  ownerLabel: 'Personal Notebook & Career Journal',
  sidebarCollapsed: false,
  planningCycle: 'weekly',
  goals: [],
  ...DEFAULT_APPEARANCE,
};

const DEFAULT_REWARD_STATS = {
  totalCompleted: 0,
  streak: 0,
  completedThisMonth: 0,
  rewardStep: 5,
  progressToNext: 0,
  remainingToNext: 5,
  nextMilestone: 5,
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
    tasks: [],
    dailyNotes: [],
    dreamJobs: [],
    achievements: [],
    rewards: [],
    rewardStats: DEFAULT_REWARD_STATS,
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

function purgeLegacyLocalTokens() {
  try {
    for (const k of LEGACY_TOKEN_KEYS) localStorage.removeItem(k);
  } catch {}
}

const ArchiveContext = createContext(null);

export function ArchiveProvider({ children }) {
  const [user, setUser] = useState(null);
  // Explicit auth state machine: 'checking_session' | 'authenticated' | 'unauthenticated' | 'network_error'
  const [authStatus, setAuthStatus] = useState('checking_session');
  const [storageMode, setStorageMode] = useState('mongodb'); // 'mongodb' | 'offline'
  const [serverError, setServerError] = useState('');
  const [data, setData] = useState(emptyWorkspace);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [viewPrefs, setViewPrefs] = useState(DEFAULT_VIEW_PREFS);
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [quickAddState, setQuickAddState] = useState({ open: false, type: 'project' });
  const [editRecordState, setEditRecordState] = useState({ open: false, type: null, id: null, record: null });
  const [peekRecord, setPeekRecord] = useState(null);

  // Short-lived access token strictly in memory (HttpOnly cookie handles persistence)
  const accessTokenRef = useRef(null);
  const refreshPromiseRef = useRef(null);
  const serverOnline = useRef(false);

  const setAccessToken = useCallback((token) => {
    accessTokenRef.current = token || null;
    if (token) setApiMemoryToken(token);
    else clearApiMemoryToken();
  }, []);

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

  const openEdit = useCallback((type, recordOrId) => {
    const isObj = recordOrId && typeof recordOrId === 'object';
    setEditRecordState({
      open: true,
      type,
      id: isObj ? recordOrId._id : recordOrId,
      record: isObj ? recordOrId : null,
    });
  }, []);
  const closeEdit = useCallback(() => {
    setEditRecordState({ open: false, type: null, id: null, record: null });
  }, []);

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
      tasks: Array.isArray(payload?.tasks) ? payload.tasks : [],
      dailyNotes: Array.isArray(payload?.dailyNotes) ? payload.dailyNotes : [],
      dreamJobs: Array.isArray(payload?.dreamJobs) ? payload.dreamJobs : [],
      achievements: Array.isArray(payload?.achievements) ? payload.achievements : [],
      rewards: Array.isArray(payload?.rewards) ? payload.rewards : [],
      rewardStats: payload?.rewardStats || DEFAULT_REWARD_STATS,
    });
  }, []);

  // Single fixed Soft Pastel Editorial light theme (no theme-switcher flicker)
  useEffect(() => {
    try { localStorage.removeItem('graveyard_appearance_hint_v1'); } catch {}
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-theme-pref');
    document.documentElement.removeAttribute('data-contrast');
  }, []);

  const applyUserSession = useCallback(
    (nextUser, workspacePayload) => {
      const mergedSettings = { ...DEFAULT_SETTINGS, ...(nextUser?.settings || {}) };
      setUser(nextUser);
      setSettings(mergedSettings);
      setViewPrefs(loadUserViewPrefs(nextUser?._id));
      applyWorkspace(workspacePayload || emptyWorkspace());
    },
    [applyWorkspace]
  );

  const clearSessionState = useCallback(() => {
    setAccessToken(null);
    purgeLegacyLocalTokens();
    setUser(null);
    setData(emptyWorkspace());
    setSettings(DEFAULT_SETTINGS);
    setViewPrefs(DEFAULT_VIEW_PREFS);
    setPeekRecord(null);
    setEditRecordState({ open: false, type: null, id: null, record: null });
    setCommandOpen(false);
    clearServiceWorkerCaches();
  }, [setAccessToken]);

  const authHeaders = useCallback(() => {
    return accessTokenRef.current ? { Authorization: `Bearer ${accessTokenRef.current}` } : {};
  }, []);

  // Deduplicated silent session renewal via HttpOnly rotating refresh cookie.
  // Returns { status: 'ok' | 'unauthorized' | 'network_error', payload?, message? }
  // NEVER clears the session on transient network/timeout/5xx errors.
  const refreshSession = useCallback(async () => {
    if (refreshPromiseRef.current) return refreshPromiseRef.current;
    refreshPromiseRef.current = (async () => {
      try {
        const res = await fetch(apiUrl('/api/auth/refresh'), {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
          signal: AbortSignal.timeout(20000),
        });
        if (res.status === 401) {
          return { status: 'unauthorized' };
        }
        if (!res.ok) {
          return {
            status: 'network_error',
            message: res.status === 503
              ? 'Database or server is temporarily starting up. Please retry.'
              : `Server temporarily unavailable (${res.status}).`,
          };
        }
        const payload = await res.json().catch(() => null);
        if (!payload?.token) {
          return { status: 'network_error', message: 'Invalid response from auth server.' };
        }
        setAccessToken(payload.token);
        return { status: 'ok', payload };
      } catch {
        return {
          status: 'network_error',
          message: 'Cannot reach the server right now. Check your connection and retry.',
        };
      } finally {
        refreshPromiseRef.current = null;
      }
    })();
    return refreshPromiseRef.current;
  }, [setAccessToken]);

  const refreshWorkspace = useCallback(async () => {
    let token = accessTokenRef.current;
    if (!token) {
      const result = await refreshSession();
      if (result.status === 'unauthorized') {
        clearSessionState();
        setAuthStatus('unauthenticated');
        return;
      }
      if (result.status !== 'ok') {
        pushToast(result.message || 'Network error while restoring session.', 'error');
        return;
      }
      token = result.payload.token;
    }
    const res = await fetch(apiUrl('/api/archive'), {
      credentials: 'include',
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      clearSessionState();
      setAuthStatus('unauthenticated');
      return;
    }
    if (res.ok) {
      const payload = await res.json();
      applyUserSession(payload.user, payload);
      setAuthStatus('authenticated');
    }
  }, [applyUserSession, clearSessionState, pushToast, refreshSession]);

  // Boot: restore session from in-memory token or HttpOnly refresh cookie BEFORE rendering login screen.
  // Only transitions to 'unauthenticated' on a genuine 401 response.
  const checkServerAndBoot = useCallback(async () => {
    purgeLegacyLocalTokens();
    setServerError('');
    setAuthStatus('checking_session');

    let token = accessTokenRef.current;
    if (!token) {
      const result = await refreshSession();
      if (result.status === 'unauthorized') {
        serverOnline.current = true;
        setStorageMode('mongodb');
        clearSessionState();
        setAuthStatus('unauthenticated');
        return;
      }
      if (result.status !== 'ok') {
        serverOnline.current = false;
        setStorageMode('offline');
        setServerError(result.message || 'Cannot reach backend server. Ensure you are online and retry.');
        setAuthStatus('network_error');
        return;
      }
      token = result.payload.token;
    }

    try {
      const res = await fetch(apiUrl('/api/archive'), {
        credentials: 'include',
        cache: 'no-store',
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(20000),
      });
      if (res.status === 401) {
        serverOnline.current = true;
        setStorageMode('mongodb');
        clearSessionState();
        setAuthStatus('unauthenticated');
        return;
      }
      if (!res.ok) {
        serverOnline.current = false;
        setStorageMode('offline');
        setServerError('Workspace temporarily unavailable. Please retry.');
        setAuthStatus('network_error');
        return;
      }
      const payload = await res.json();
      serverOnline.current = true;
      setStorageMode('mongodb');
      applyUserSession(payload.user, payload);
      setAuthStatus('authenticated');
    } catch {
      serverOnline.current = false;
      setStorageMode('offline');
      setServerError('Network error while loading your workspace. Your session is preserved — please retry.');
      setAuthStatus('network_error');
    }
  }, [applyUserSession, clearSessionState, refreshSession]);

  useEffect(() => {
    checkServerAndBoot();
  }, [checkServerAndBoot]);

  // ===== API REQUEST HELPER WITH AUTOMATIC SILENT TOKEN RENEWAL =====
  const apiRequest = useCallback(
    async (path, method = 'GET', body, isRetry = false) => {
      const res = await fetch(apiUrl(path), {
        method,
        credentials: 'include',
        cache: 'no-store',
        headers: {
          ...authHeaders(),
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });

      if (res.status === 401 && !isRetry) {
        const result = await refreshSession();
        if (result.status === 'ok') {
          return apiRequest(path, method, body, true);
        }
        if (result.status === 'network_error') {
          throw new Error(result.message || 'Temporary network error. Please try again.');
        }
        clearSessionState();
        setAuthStatus('unauthenticated');
        pushToast('Session expired. Please sign in again.', 'error');
        throw new Error('Session expired. Please sign in again.');
      }

      if (res.status === 401) {
        clearSessionState();
        setAuthStatus('unauthenticated');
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
    [authHeaders, clearSessionState, pushToast, refreshSession]
  );

  // ===== AUTH METHODS =====
  const register = useCallback(
    async ({ name, email, password, rememberMe = true }) => {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = name.trim();
      if (cleanName.length < 2) throw new Error('Name must be at least 2 characters.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error('Enter a valid email address.');
      if (password.length < 8) throw new Error('Password must be at least 8 characters.');

      const res = await fetch(apiUrl('/api/auth/register'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: cleanName, email: cleanEmail, password, rememberMe }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.message || 'Registration failed.');

      serverOnline.current = true;
      setStorageMode('mongodb');
      setAccessToken(out.token);

      const archRes = await fetch(apiUrl('/api/archive'), {
        credentials: 'include',
        headers: { Authorization: `Bearer ${out.token}` },
      });
      const workspace = archRes.ok ? await archRes.json() : emptyWorkspace();
      applyUserSession(out.user, workspace);
      setAuthStatus('authenticated');
      pushToast('Account created — your workspace is ready', 'success');
      return out.user;
    },
    [applyUserSession, pushToast, setAccessToken]
  );

  const login = useCallback(
    async ({ email, password, rememberMe = true }) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) throw new Error('Email and password are required.');

      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password, rememberMe }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(out.message || 'Invalid email or password.');
        if (out.code) err.code = out.code;
        throw err;
      }

      serverOnline.current = true;
      setStorageMode('mongodb');
      setAccessToken(out.token);

      const archRes = await fetch(apiUrl('/api/archive'), {
        credentials: 'include',
        headers: { Authorization: `Bearer ${out.token}` },
      });
      if (!archRes.ok) {
        clearSessionState();
        setAuthStatus('unauthenticated');
        throw new Error('Failed to load your workspace.');
      }
      const workspace = await archRes.json();
      applyUserSession(out.user, workspace);
      setAuthStatus('authenticated');
      pushToast(`Welcome back, ${out.user.name}`, 'success');
      return out.user;
    },
    [applyUserSession, clearSessionState, pushToast, setAccessToken]
  );

  const logout = useCallback(async () => {
    try {
      await fetch(apiUrl('/api/auth/logout'), {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
      });
    } catch {}
    clearSessionState();
    setAuthStatus('unauthenticated');
    pushToast('Signed out', 'info');
  }, [authHeaders, clearSessionState, pushToast]);

  const verifyLogin = useCallback(
    async ({ email, code, rememberMe = true }) => {
      const cleanEmail = email.trim().toLowerCase();
      const res = await fetch(apiUrl('/api/auth/verify-login'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, code: String(code || '').trim(), rememberMe }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.message || 'Invalid or expired verification code.');

      serverOnline.current = true;
      setStorageMode('mongodb');
      setAccessToken(out.token);

      const archRes = await fetch(apiUrl('/api/archive'), {
        credentials: 'include',
        headers: { Authorization: `Bearer ${out.token}` },
      });
      if (!archRes.ok) {
        clearSessionState();
        setAuthStatus('unauthenticated');
        throw new Error('Failed to load your workspace.');
      }
      const workspace = await archRes.json();
      applyUserSession(out.user, workspace);
      setAuthStatus('authenticated');
      pushToast('Identity verified — welcome back', 'success');
      return out.user;
    },
    [applyUserSession, clearSessionState, pushToast, setAccessToken]
  );

  const resendVerification = useCallback(async ({ email }) => {
    const cleanEmail = email.trim().toLowerCase();
    const res = await fetch(apiUrl('/api/auth/resend-verification'), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail }),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.message || 'Failed to resend verification code.');
    return out;
  }, []);

  const secureAccount = useCallback(
    async ({ email, code, newPassword = '' }) => {
      const cleanEmail = email.trim().toLowerCase();
      const res = await fetch(apiUrl('/api/auth/secure-account'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, code: String(code || '').trim(), newPassword }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.message || 'Failed to secure account.');
      clearSessionState();
      setAuthStatus('unauthenticated');
      return out;
    },
    [clearSessionState]
  );

  const changePassword = useCallback(
    async ({ currentPassword, newPassword, signOutOthers = true }) => {
      const out = await apiRequest('/api/auth/change-password', 'POST', {
        currentPassword,
        newPassword,
        signOutOthers,
      });
      pushToast(out.message || 'Password updated', 'success');
      return out;
    },
    [apiRequest, pushToast]
  );

  const signOutAllDevices = useCallback(
    async (includeCurrent = false) => {
      const out = await apiRequest('/api/auth/sign-out-all', 'POST', { includeCurrent });
      if (includeCurrent) {
        clearSessionState();
        setAuthStatus('unauthenticated');
      }
      pushToast(out.message || 'Devices signed out', 'info');
      return out;
    },
    [apiRequest, clearSessionState, pushToast]
  );

  const extractSmartEntry = useCallback(
    async ({ type, text }) => {
      return apiRequest('/api/smart-entry/extract', 'POST', { type, text });
    },
    [apiRequest]
  );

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

  // ===== CRUD HELPERS =====
  const createRecord = useCallback(
    async (collection, payload, label) => {
      try {
        const saved = await apiRequest(`/api/${collection}`, 'POST', payload);
        setData((prev) => ({ ...prev, [collection]: [saved, ...prev[collection]] }));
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
        setData((prev) => {
          const nextCollection = prev[collection].map((item) => (item._id === id ? updated : item));
          const next = { ...prev, [collection]: nextCollection };
          // Keep linked job company names in sync immediately in the UI
          if (collection === 'companies' && updated?.name) {
            next.jobs = prev.jobs.map((j) =>
              j.companyId === id ? { ...j, company: updated.name } : j
            );
          }
          return next;
        });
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

  // Dream Jobs (linked to a Company)
  const addDreamJob = useCallback((d) => createRecord('dream-jobs', d, 'Dream job'), [createRecord]);
  const updateDreamJob = useCallback((id, patch) => updateRecord('dream-jobs', id, patch, 'Dream job'), [updateRecord]);
  const deleteDreamJob = useCallback((id) => deleteRecord('dream-jobs', id, 'Dream job'), [deleteRecord]);

  // Achievements (permanent meaningful accomplishments)
  const addAchievement = useCallback((a) => createRecord('achievements', a, 'Achievement'), [createRecord]);
  const updateAchievement = useCallback((id, patch) => updateRecord('achievements', id, patch, 'Achievement'), [updateRecord]);
  const deleteAchievement = useCallback((id) => deleteRecord('achievements', id, 'Achievement'), [deleteRecord]);

  // Tasks (shared Daily / Weekly / Monthly Quests & Project Tasks)
  const getTodayKey = () => {
    const dt = new Date();
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  };

  const addTask = useCallback(
    async (payload) => {
      const out = await apiRequest('/api/tasks', 'POST', { ...payload, todayKey: getTodayKey() });
      if (out?.task) {
        setData((prev) => ({ ...prev, tasks: [...prev.tasks, out.task] }));
      }
      pushToast('Task added', 'success');
      return out?.task;
    },
    [apiRequest, pushToast]
  );

  const updateTask = useCallback(
    async (id, patch) => {
      const out = await apiRequest(`/api/tasks/${encodeURIComponent(id)}`, 'PATCH', {
        ...patch,
        todayKey: getTodayKey(),
      });
      if (out?.task) {
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t._id === id ? out.task : t)),
          rewards: Array.isArray(out.rewards) ? out.rewards : prev.rewards,
          rewardStats: out.rewardStats || prev.rewardStats,
        }));
      }
      return out;
    },
    [apiRequest]
  );

  const deleteTask = useCallback(
    async (id) => {
      const out = await apiRequest(`/api/tasks/${encodeURIComponent(id)}?todayKey=${getTodayKey()}`, 'DELETE');
      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t._id !== id),
        rewards: Array.isArray(out?.rewards) ? out.rewards : prev.rewards,
        rewardStats: out?.rewardStats || prev.rewardStats,
      }));
      pushToast('Task deleted', 'info');
    },
    [apiRequest, pushToast]
  );

  const reorderTasks = useCallback(
    async (orderedIds) => {
      setData((prev) => {
        const orderMap = new Map(orderedIds.map((id, i) => [id, i]));
        const next = [...prev.tasks].sort(
          (a, b) => (orderMap.get(a._id) ?? 9999) - (orderMap.get(b._id) ?? 9999)
        );
        return { ...prev, tasks: next };
      });
      await apiRequest('/api/tasks/reorder', 'POST', { orderedIds }).catch(() => {});
    },
    [apiRequest]
  );

  // Daily Notes (one per local YYYY-MM-DD date)
  const saveDailyNote = useCallback(
    async (date, content) => {
      const saved = await apiRequest(`/api/daily-notes/${encodeURIComponent(date)}`, 'PUT', { content });
      if (saved?.empty) {
        return null;
      }
      setData((prev) => {
        const exists = prev.dailyNotes.some((n) => n.date === date);
        const nextNotes = exists
          ? prev.dailyNotes.map((n) => (n.date === date ? saved : n))
          : [saved, ...prev.dailyNotes].sort((a, b) => b.date.localeCompare(a.date));
        return { ...prev, dailyNotes: nextNotes };
      });
      return saved;
    },
    [apiRequest]
  );

  const deleteDailyNote = useCallback(
    async (date) => {
      await apiRequest(`/api/daily-notes/${encodeURIComponent(date)}`, 'DELETE');
      setData((prev) => ({ ...prev, dailyNotes: prev.dailyNotes.filter((n) => n.date !== date) }));
      pushToast('Note deleted', 'info');
    },
    [apiRequest, pushToast]
  );

  // ===== BACKUP / EXPORT / IMPORT =====
  const exportArchive = useCallback(async () => {
    try {
      let res = await fetch(apiUrl('/api/archive/export'), {
        credentials: 'include',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        const result = await refreshSession();
        if (result.status === 'ok') {
          res = await fetch(apiUrl('/api/archive/export'), {
            credentials: 'include',
            cache: 'no-store',
            headers: { Authorization: `Bearer ${result.payload.token}` },
          });
        } else if (result.status === 'network_error') {
          throw new Error(result.message || 'Temporary network error. Please try again.');
        }
      }
      if (res.status === 401) {
        clearSessionState();
        setAuthStatus('unauthenticated');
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
  }, [authHeaders, clearSessionState, pushToast, refreshSession]);

  const importArchive = useCallback(
    async (payload) => {
      const result = await apiRequest('/api/archive/import', 'POST', payload);
      applyWorkspace(result);
      pushToast(result.message || 'Workspace imported', 'success');
      return result;
    },
    [apiRequest, applyWorkspace, pushToast]
  );

  const loadSampleTemplate = useCallback(async () => {
    const result = await apiRequest('/api/archive/load-sample', 'POST', {});
    applyWorkspace(result);
    pushToast(result.message || 'Optional sample template loaded', 'success');
    return result;
  }, [apiRequest, applyWorkspace, pushToast]);

  const value = {
    user,
    authStatus,
    authReady: authStatus !== 'checking_session',
    storageMode,
    serverError,
    retryConnection: checkServerAndBoot,
    refreshWorkspace,
    register,
    login,
    verifyLogin,
    resendVerification,
    secureAccount,
    changePassword,
    signOutAllDevices,
    extractSmartEntry,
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
    editRecordState,
    openEdit,
    closeEdit,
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
    addDreamJob,
    updateDreamJob,
    deleteDreamJob,
    addAchievement,
    updateAchievement,
    deleteAchievement,
    addTask,
    updateTask,
    deleteTask,
    reorderTasks,
    saveDailyNote,
    deleteDailyNote,
    exportArchive,
    importArchive,
    loadSampleTemplate,
    resetToDemo: loadSampleTemplate,
  };

  return <ArchiveContext.Provider value={value}>{children}</ArchiveContext.Provider>;
}

export function useArchive() {
  const ctx = useContext(ArchiveContext);
  if (!ctx) throw new Error('useArchive must be used inside ArchiveProvider');
  return ctx;
}
