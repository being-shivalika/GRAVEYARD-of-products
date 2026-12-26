import { useRef, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { relativeTime } from '../types/constants';
import AppearanceSection from '../Components/settings/AppearanceSection';
import { IconDownload, IconUpload, IconPlus, IconLogOut, IconTrash } from '../Components/ui/Icons';

function formatDeviceLabel(ua = '') {
  const s = String(ua);
  const os = /android/i.test(s)
    ? 'Android'
    : /iphone|ipad|ipod/i.test(s)
    ? 'iOS'
    : /windows/i.test(s)
    ? 'Windows'
    : /mac os/i.test(s)
    ? 'macOS'
    : /linux/i.test(s)
    ? 'Linux'
    : 'Device';
  const browser = /edg/i.test(s)
    ? 'Edge'
    : /chrome/i.test(s) && !/edg/i.test(s)
    ? 'Chrome'
    : /firefox/i.test(s)
    ? 'Firefox'
    : /safari/i.test(s) && !/chrome/i.test(s)
    ? 'Safari'
    : 'Browser';
  return `${browser} on ${os}`;
}

export default function Settings() {
  const {
    user,
    logout,
    listSessions,
    revokeSession,
    updateProfile,
    settings,
    updateSettings,
    storageMode,
    companies,
    projects,
    jobs,
    opportunities,
    skills,
    learningLogs,
    exportArchive,
    importArchive,
    loadSampleTemplate,
    confirm,
    pushToast,
  } = useArchive();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [displayName, setDisplayName] = useState(user?.name || '');
  const [importReport, setImportReport] = useState(null);
  const [importing, setImporting] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);

  useEffect(() => {
    setDisplayName(user?.name || '');
  }, [user?.name]);

  const loadActiveSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const list = await listSessions();
      setSessions(list);
    } catch {
      setSessions([]);
    } finally {
      setSessionsLoading(false);
    }
  }, [listSessions]);

  useEffect(() => {
    loadActiveSessions();
  }, [loadActiveSessions]);

  const handleRevokeSession = async (s) => {
    const ok = await confirm({
      title: s.current ? 'Sign out this device?' : 'Revoke device session?',
      message: s.current
        ? 'This will end your current session and return you to the sign-in screen.'
        : `Signs out ${formatDeviceLabel(s.userAgent)}. Other devices stay signed in.`,
      confirmLabel: s.current ? 'Sign out' : 'Revoke',
    });
    if (!ok) return;
    await revokeSession(s._id, s.current);
    if (s.current) {
      navigate('/login');
    } else {
      loadActiveSessions();
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportReport(null);
    setImporting(true);
    try {
      const text = await file.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error('The selected file is not valid JSON.');
      }
      const result = await importArchive(parsed);
      setImportReport({
        ok: true,
        message: result.message,
        imported: result.imported || {},
        skipped: result.skipped || {},
        errors: result.errors || [],
      });
    } catch (err) {
      setImportReport({
        ok: false,
        message: err.message || 'Import failed.',
        errors: err.details || [],
      });
      pushToast(err.message || 'Invalid backup file', 'error');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleLoadSample = async () => {
    const ok = await confirm({
      title: 'Load optional sample template?',
      message: 'Adds sample companies, projects, applications, opportunities, skills, and logs to your personal workspace. Existing records are kept and duplicates are skipped.',
      confirmLabel: 'Load Sample Template',
      tone: 'primary',
    });
    if (!ok) return;
    const result = await loadSampleTemplate();
    setImportReport({
      ok: true,
      message: result.message,
      imported: result.imported || {},
      skipped: result.skipped || {},
      errors: result.errors || [],
    });
  };

  const totalImported = importReport?.imported
    ? Object.values(importReport.imported).reduce((a, b) => a + b, 0)
    : 0;
  const totalSkipped = importReport?.skipped
    ? Object.values(importReport.skipped).reduce((a, b) => a + b, 0)
    : 0;

  return (
    <div className="max-w-3xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6">
      <header className="border-b border-[#ecece7] pb-4">
        <h1 className="text-lg sm:text-xl font-semibold text-[#1c1c1a] tracking-tight">Settings</h1>
        <p className="text-xs text-[#787870]">Account, active devices, workspace preferences, and backups</p>
      </header>

      {/* Account Profile */}
      <section className="p-4 sm:p-5 rounded-xl sm:rounded-lg border border-[#e8e8e3] bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#1c1c1a]">Account</h2>
            <p className="text-xs text-[#787870] truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="nb-btn-secondary"
          >
            <IconLogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
          <div className="flex-1">
            <label className="nb-label">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="nb-input"
            />
          </div>
          <button
            type="button"
            onClick={() => updateProfile({ name: displayName }).catch((err) => pushToast(err.message, 'error'))}
            className="nb-btn-primary sm:h-9"
          >
            Save
          </button>
        </div>
      </section>

      {/* Active Device Sessions (Real MongoDB-backed session management) */}
      <section className="p-4 sm:p-5 rounded-xl sm:rounded-lg border border-[#e8e8e3] bg-white space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#1c1c1a]">Active Sessions</h2>
            <p className="text-xs text-[#787870]">
              Secured with rotating HttpOnly cookies · {isStandalone ? 'Running as installed app' : 'Running in browser'}
            </p>
          </div>
          <button type="button" onClick={loadActiveSessions} className="nb-btn-ghost text-xs">
            Refresh
          </button>
        </div>

        {sessionsLoading ? (
          <p className="text-xs text-[#84847c] py-2">Loading sessions...</p>
        ) : sessions.length === 0 ? (
          <p className="text-xs text-[#84847c] py-2">No active sessions found.</p>
        ) : (
          <div className="divide-y divide-[#f0f0ec] border-t border-[#f0f0ec]">
            {sessions.map((s) => (
              <div key={s._id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#1c1c1a]">
                    <span>{formatDeviceLabel(s.userAgent)}</span>
                    {s.current && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[10px] text-[#166534]">
                        This device
                      </span>
                    )}
                    {s.rememberMe && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#f4f4f1] border border-[#e3e3de] text-[10px] text-[#52524c]">
                        Persistent
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#84847c] mt-0.5">
                    Last active {relativeTime(s.lastActiveAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRevokeSession(s)}
                  className="nb-btn-ghost text-[#9f2d3f] hover:bg-[#fff1f2] shrink-0"
                >
                  <IconTrash className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{s.current ? 'Sign out' : 'Revoke'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Appearance & Accessibility */}
      <AppearanceSection />

      {/* Workspace Preferences */}
      <section className="p-4 sm:p-5 rounded-xl sm:rounded-lg border border-[#e8e8e3] bg-white space-y-4">
        <h2 className="text-sm font-semibold text-[#1c1c1a]">Workspace</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="nb-label">Workspace Title</label>
            <input
              type="text"
              value={settings.archiveTitle}
              onChange={(e) => updateSettings({ archiveTitle: e.target.value })}
              className="nb-input"
            />
          </div>
          <div>
            <label className="nb-label">Subtitle</label>
            <input
              type="text"
              value={settings.ownerLabel}
              onChange={(e) => updateSettings({ ownerLabel: e.target.value })}
              className="nb-input"
            />
          </div>
        </div>
      </section>

      {/* Personal Data Backup & Restore */}
      <section className="p-4 sm:p-5 rounded-xl sm:rounded-lg border border-[#e8e8e3] bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#1c1c1a]">Personal Data Backup &amp; Restore</h2>
            <p className="text-xs text-[#787870] mt-0.5">
              {companies.length} companies · {projects.length} projects · {jobs.length} applications · {opportunities.length} opportunities · {skills.length} skills · {learningLogs.length} logs
            </p>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full border font-mono text-[10px] ${
              storageMode === 'mongodb'
                ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'
                : 'border-[#fde68a] bg-[#fffbeb] text-[#92400e]'
            }`}
          >
            {storageMode === 'mongodb' ? 'MongoDB Synced' : 'Offline'}
          </span>
        </div>

        <p className="text-[11px] text-[#787870] leading-relaxed">
          Exports include only your own private records and preserve internal links. Imports validate schemas, skip duplicates, and reassign ownership strictly to your account.
        </p>

        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 pt-1">
          <button type="button" onClick={exportArchive} className="nb-btn-secondary">
            <IconDownload className="w-3.5 h-3.5" /> Export Backup JSON
          </button>
          <button
            type="button"
            disabled={importing}
            onClick={() => fileRef.current?.click()}
            className="nb-btn-secondary"
          >
            <IconUpload className="w-3.5 h-3.5" /> {importing ? 'Importing...' : 'Import Backup JSON'}
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleImport} className="hidden" />
          <button type="button" onClick={handleLoadSample} className="nb-btn-secondary sm:ml-auto">
            <IconPlus className="w-3.5 h-3.5" /> Load Sample Template
          </button>
        </div>

        {importReport && (
          <div
            className={`p-3 rounded-lg border text-xs space-y-1.5 ${
              importReport.ok
                ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'
                : 'border-[#f2cfd4] bg-[#fff5f6] text-[#9f2d3f]'
            }`}
          >
            <div className="font-medium">{importReport.message}</div>
            {importReport.ok && (
              <div className="font-mono text-[11px]">
                Imported: {totalImported} · Skipped duplicates/invalid: {totalSkipped}
              </div>
            )}
            {importReport.errors?.length > 0 && (
              <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                {importReport.errors.slice(0, 8).map((errMsg, idx) => (
                  <li key={idx}>{errMsg}</li>
                ))}
                {importReport.errors.length > 8 && (
                  <li>...and {importReport.errors.length - 8} more issue(s).</li>
                )}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
