import { useRef, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { useArchive } from '../data/archiveStore';
import PageHeader from '../Components/ui/PageHeader';
import { IconDownload, IconUpload, IconPlus, IconLogOut, IconSettings, IconCheck, IconShield } from '../Components/ui/Icons';

export default function Settings() {
  const {
    user,
    logout,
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

  useEffect(() => {
    setDisplayName(user?.name || '');
  }, [user?.name]);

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
      title: 'Load sample data?',
      message: 'Adds example entries alongside your own. Duplicates are skipped.',
      confirmLabel: 'Load sample',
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
        eyebrow="Settings"
        character="cemeteryGate"
        title="Make this space yours."
        countTone="amber"
        subtitle="Account, preferences and backups."
        actions={
          <Link
            to="/security"
            className="w-10 h-10 rounded-[9px] bg-white border border-[var(--border-default)] text-[#242424] hover:border-[#D99543] hover:bg-[#FFFBEB] flex items-center justify-center transition-colors"
            title="Security"
            aria-label="Security"
          >
            <IconShield className="w-[18px] h-[18px]" />
          </Link>
        }
      />

      {/* Account Profile */}
      <section className="ed-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-light)]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="nb-icon-chip w-9 h-9 rounded-[9px]">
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
            className="nb-btn-secondary"
          >
            <IconLogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1">
            <label className="nb-label">Display name</label>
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
            className="nb-btn-primary sm:h-[40px]"
          >
            <IconCheck className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </section>

      {/* Workspace Preferences */}
      <section className="ed-card p-6 space-y-4">
        <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">Notebook</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="nb-label">Title</label>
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
          <div className="sm:col-span-2 pt-1">
            <label className="nb-label">Planning cycle</label>
            <div className="inline-flex p-1 gap-1 rounded-[9px] bg-[#F0F0ED] border border-[#E8E7E3]">
              {[
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
              ].map((opt) => {
                const active = (settings.planningCycle || 'weekly') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateSettings({ planningCycle: opt.id })}
                    className={`h-8 px-4 rounded-[7px] text-[13px] cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#242424] text-white font-semibold'
                        : 'text-[#5D5D59] font-medium hover:text-[#242424]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="ed-card p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">Personal Data Backup &amp; Restore</h2>
            <p className="text-[13.5px] text-[var(--ink-secondary)]">
              Export or restore your personal records.
            </p>
            <p className="text-[12px] text-[var(--ink-muted)] pt-0.5">
              {companies.length} companies · {projects.length} projects · {jobs.length} applications · {opportunities.length} opportunities · {skills.length} skills · {learningLogs.length} notes
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded-[6px] border text-[11px] font-semibold shrink-0 ${
              storageMode === 'mongodb'
                ? 'border-[#C6D1BF] bg-[#ECF0E9] text-[#364430]'
                : 'border-[#EAC69A] bg-[#FDF1E0] text-[#7A4A12]'
            }`}
          >
            {storageMode === 'mongodb' ? 'Synced' : 'Offline'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button type="button" onClick={exportArchive} className="nb-btn-primary">
            <IconDownload className="w-3.5 h-3.5 shrink-0" />
            <span>Export</span>
          </button>
          <button
            type="button"
            disabled={importing}
            onClick={() => fileRef.current?.click()}
            className="nb-btn-secondary"
          >
            <IconUpload className="w-3.5 h-3.5 shrink-0" />
            <span>{importing ? 'Importing...' : 'Import'}</span>
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleImport} className="hidden" />
          <button type="button" onClick={handleLoadSample} className="nb-btn-ghost sm:ml-auto">
            <IconPlus className="w-3.5 h-3.5 shrink-0" />
            <span>Load sample</span>
          </button>
        </div>

        {importReport && (
          <div
            className={`p-3.5 rounded-[8px] border text-[12.5px] space-y-1.5 ${
              importReport.ok
                ? 'border-[#C6D1BF] bg-[#ECF0E9] text-[#364430]'
                : 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)]'
            }`}
          >
            <div className="font-medium">{importReport.message}</div>
            {importReport.ok && (
              <div className="font-mono text-[11px]">
                Imported: {totalImported} · Skipped: {totalSkipped}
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
