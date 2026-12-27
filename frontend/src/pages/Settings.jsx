import { useRef, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { relativeTime } from '../types/constants';
import PageHeader from '../Components/ui/PageHeader';
import { IconDownload, IconUpload, IconPlus, IconLogOut, IconTrash, IconSettings, IconCheck } from '../Components/ui/Icons';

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
      tone: 'danger',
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
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-6">
      <PageHeader
        icon={IconSettings}
        title="Settings"
        countTone="butter"
        subtitle="Account, active devices, workspace preferences, and backups"
      />

      {/* Account Profile */}
      <section className="ed-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-light)]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="tone-lavender nb-icon-chip w-9 h-9 rounded-[9px]">
              <IconCheck className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">Account</h2>
              <p className="text-[12.5px] text-[var(--ink-muted)] truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="nb-btn-rose"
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
            className="nb-btn-butter sm:h-[36px]"
          >
            <IconCheck className="w-3.5 h-3.5" /> Save Changes
          </button>
        </div>
      </section>

      {/* Active Sessions */}
      <section className="ed-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">Active Sessions</h2>
            <p className="text-[12.5px] text-[var(--ink-muted)]">
              Secured with rotating HttpOnly cookies · {isStandalone ? 'Running as installed app' : 'Running in browser'}
            </p>
          </div>
          <button type="button" onClick={loadActiveSessions} className="nb-btn-ghost text-xs">
            Refresh
          </button>
        </div>

        {sessionsLoading ? (
          <p className="text-[12.5px] text-[var(--ink-muted)] py-2">Loading sessions...</p>
        ) : sessions.length === 0 ? (
          <p className="text-[12.5px] text-[var(--ink-muted)] py-2">No active sessions found.</p>
        ) : (
          <div className="divide-y divide-[var(--border-light)] border-t border-[var(--border-light)]">
            {sessions.map((s) => (
              <div key={s._id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium text-[var(--ink-primary)]">
                    <span>{formatDeviceLabel(s.userAgent)}</span>
                    {s.current && (
                      <span className="px-1.5 py-0.5 rounded-[4px] bg-[var(--accent-sage-tint)] border border-[var(--accent-sage-border)] text-[10.5px] font-medium text-[var(--accent-sage-ink)]">
                        This device
                      </span>
                    )}
                    {s.rememberMe && (
                      <span className="px-1.5 py-0.5 rounded-[4px] bg-[var(--bg-surface-alt)] border border-[var(--border-default)] text-[10.5px] text-[var(--ink-secondary)]">
                        Persistent
                      </span>
                    )}
                  </div>
                  <div className="text-[11.5px] text-[var(--ink-muted)] mt-0.5">
                    Last active {relativeTime(s.lastActiveAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRevokeSession(s)}
                  className="nb-btn-danger h-8 min-h-[30px] px-2.5 text-[12px] shrink-0"
                >
                  <IconTrash className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{s.current ? 'Sign out' : 'Revoke'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Workspace Preferences */}
      <section className="ed-card p-5 space-y-4">
        <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">Workspace</h2>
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
      <section className="ed-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">Personal Data Backup &amp; Restore</h2>
            <p className="text-[12.5px] text-[var(--ink-muted)] mt-0.5">
              {companies.length} companies · {projects.length} projects · {jobs.length} applications · {opportunities.length} opportunities · {skills.length} skills · {learningLogs.length} logs
            </p>
          </div>
          <span
            className={`px-2 py-0.5 rounded-[5px] border font-mono text-[11px] font-medium ${
              storageMode === 'mongodb'
                ? 'border-[var(--accent-sage-border)] bg-[var(--accent-sage-tint)] text-[var(--accent-sage-ink)]'
                : 'border-[var(--accent-orange-border)] bg-[var(--accent-orange-tint)] text-[var(--accent-orange-ink)]'
            }`}
          >
            {storageMode === 'mongodb' ? 'MongoDB Synced' : 'Offline'}
          </span>
        </div>

        <p className="text-[12.5px] text-[var(--ink-muted)] leading-relaxed">
          Exports include only your private records and preserve internal links. Imports validate schemas, skip duplicates, and assign ownership strictly to your account.
        </p>

        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 pt-1">
          <button type="button" onClick={exportArchive} className="nb-btn-blue">
            <IconDownload className="w-3.5 h-3.5" /> Export Backup JSON
          </button>
          <button
            type="button"
            disabled={importing}
            onClick={() => fileRef.current?.click()}
            className="nb-btn-lavender"
          >
            <IconUpload className="w-3.5 h-3.5" /> {importing ? 'Importing...' : 'Import Backup JSON'}
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleImport} className="hidden" />
          <button type="button" onClick={handleLoadSample} className="nb-btn-sage sm:ml-auto">
            <IconPlus className="w-3.5 h-3.5" /> Load Sample Template
          </button>
        </div>

        {importReport && (
          <div
            className={`p-3 rounded-[7px] border text-xs space-y-1.5 ${
              importReport.ok
                ? 'border-[var(--accent-sage-border)] bg-[var(--accent-sage-tint)] text-[var(--accent-sage-ink)]'
                : 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)]'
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
