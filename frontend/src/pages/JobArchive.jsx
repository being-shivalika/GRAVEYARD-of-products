import { useState, useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import {
  JOB_STATUSES,
  PRIORITIES,
  getPriorityRank,
  daysUntil,
  formatDate,
  relativeTime,
} from '../types/constants';
import PageHeader from '../Components/ui/PageHeader';
import StatusBadge from '../Components/ui/StatusBadge';
import PriorityBadge from '../Components/ui/PriorityBadge';
import DeadlineBadge from '../Components/ui/DeadlineBadge';
import EmptyState from '../Components/ui/EmptyState';
import { ViewSwitcher, ColumnToggle } from '../Components/ui/TableControls';
import {
  IconPlus,
  IconSearch,
  IconTable,
  IconBoard,
  IconList,
  IconVampire,
  IconSort,
  IconArrowUpRight,
  IconTrash,
} from '../Components/ui/Icons';

const SAVED_VIEWS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'inProgress', label: 'In Progress' },
  { id: 'deadlines', label: 'Deadlines' },
  { id: 'interviews', label: 'Interviews' },
  { id: 'results', label: 'Results' },
];

const COLUMNS = [
  { id: 'name', label: 'Position / Company', locked: true },
  { id: 'category', label: 'Role Category' },
  { id: 'status', label: 'Status' },
  { id: 'priority', label: 'Priority' },
  { id: 'mode', label: 'Mode / Comp' },
  { id: 'deadline', label: 'Deadline' },
  { id: 'skills', label: 'Skill Match' },
  { id: 'updated', label: 'Updated' },
];

function getJobSurface(status) {
  if (['Interviewing', 'Interview', 'Rejected'].includes(status)) return 'var(--pastel-rose)';
  if (status === 'Offer') return 'var(--pastel-sage)';
  if (status === 'Preparing') return 'var(--pastel-butter)';
  if (status === 'Assessment') return 'var(--pastel-peach)';
  if (status === 'Applied') return 'var(--pastel-lavender)';
  return 'var(--pastel-blue)';
}

export default function JobArchive() {
  const {
    jobs,
    companies,
    viewPrefs,
    saveViewPref,
    openQuickAdd,
    setPeekRecord,
    updateJob,
    deleteJob,
    confirm,
    pushToast,
  } = useArchive();

  const view = viewPrefs.jobs || 'table';
  const setView = (v) => saveViewPref('jobs', v);

  const [savedView, setSavedView] = useState('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');
  const [sortField, setSortField] = useState('updated');
  const [sortDir, setSortDir] = useState('desc');
  const [visibleCols, setVisibleCols] = useState({});

  const toggleSort = (f) => {
    if (sortField === f) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortField(f); setSortDir('asc'); }
  };

  const matchSavedView = (j, sv) => {
    if (sv === 'active') return ['Open', 'Preparing', 'Applied', 'Assessment', 'Interviewing'].includes(j.status);
    if (sv === 'inProgress') return ['Preparing', 'Applied', 'Assessment', 'Interviewing'].includes(j.status);
    if (sv === 'deadlines') { const d = daysUntil(j.deadline); return d !== null && d >= -2 && d <= 30 && !['Rejected', 'Withdrawn', 'Ghosted', 'Offer'].includes(j.status); }
    if (sv === 'interviews') return ['Assessment', 'Interviewing'].includes(j.status);
    if (sv === 'results') return ['Offer', 'Rejected', 'Withdrawn', 'Ghosted'].includes(j.status);
    return true;
  };

  const filtered = useMemo(() => {
    let list = jobs.filter((j) => matchSavedView(j, savedView));
    if (statusFilter !== 'All') list = list.filter((j) => j.status === statusFilter);
    if (modeFilter !== 'All') list = list.filter((j) => j.workMode === modeFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (j) =>
          j.title?.toLowerCase().includes(q) ||
          j.company?.toLowerCase().includes(q) ||
          j.roleCategory?.toLowerCase().includes(q) ||
          (j.prep?.requiredSkills || []).some((s) => s.toLowerCase().includes(q))
      );
    }
    const dir = sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortField === 'name') return a.title.localeCompare(b.title) * dir;
      if (sortField === 'status') return (JOB_STATUSES.indexOf(a.status) - JOB_STATUSES.indexOf(b.status)) * dir;
      if (sortField === 'priority') return (getPriorityRank(a.priority) - getPriorityRank(b.priority)) * dir;
      if (sortField === 'deadline') return ((a.deadline || '9999').localeCompare(b.deadline || '9999')) * dir;
      return (new Date(a.updatedAt || a.createdAt || 0) - new Date(b.updatedAt || b.createdAt || 0)) * dir;
    });
    return list;
  }, [jobs, savedView, statusFilter, modeFilter, search, sortField, sortDir]);

  const colVisible = (id) => visibleCols[id] !== false;

  const handleDelete = async (e, j) => {
    e.stopPropagation();
    if (await confirm({ title: `Delete "${j.company} — ${j.title}"?`, message: 'Remove this application permanently.', confirmLabel: 'Delete' })) {
      await deleteJob(j._id);
    }
  };

  return (
    <div className="max-w-[1500px] mx-auto px-4 sm:px-6 pt-5 pb-6 sm:py-7 space-y-5">
      <PageHeader
        icon={IconVampire}
        title="Job Applications"
        count={filtered.length}
        countTone="blue"
        subtitle={`11-stage pipeline linked to ${companies.length} companies`}
        actions={
          <>
            <ViewSwitcher
              views={[
                { id: 'table', label: 'Table', icon: IconTable },
                { id: 'kanban', label: 'Pipeline', icon: IconBoard },
                { id: 'compact', label: 'List', icon: IconList },
              ]}
              active={view}
              onChange={setView}
            />
            {view === 'table' && (
              <ColumnToggle columns={COLUMNS} visible={visibleCols} onToggle={(id) => setVisibleCols((p) => ({ ...p, [id]: p[id] === false ? true : false }))} />
            )}
            <button type="button" onClick={() => openQuickAdd('job')} className="nb-btn-primary">
              <IconPlus className="w-3.5 h-3.5" /> New Application
            </button>
          </>
        }
      />

      {/* Saved View Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-nowrap pb-1">
        {SAVED_VIEWS.map((sv) => {
          const count = jobs.filter((j) => matchSavedView(j, sv.id)).length;
          const active = savedView === sv.id;
          return (
            <button
              key={sv.id}
              type="button"
              onClick={() => setSavedView(sv.id)}
              className={`h-9 px-3.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--pastel-blue)] text-[var(--pastel-blue-ink)]'
                  : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {sv.label} <span className="font-mono text-[11px] opacity-70 ml-0.5">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-4 h-4 text-[var(--ink-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search roles, companies, skills..." className="nb-input pl-9" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="nb-input w-auto text-[13px]">
          <option value="All">Status: All</option>
          {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} className="nb-input w-auto text-[13px]">
          <option value="All">Mode: All</option>
          <option value="Remote">Remote</option>
          <option value="Hybrid">Hybrid</option>
          <option value="On-site">On-site</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IconVampire className="w-6 h-6" />}
          tone="blue"
          title="No applications in this view"
          message="Track roles linked to companies and prepare in the 14-section workspace."
          actionLabel="New Application"
          onAction={() => openQuickAdd('job')}
        />
      ) : view === 'table' ? (
        <>
          {/* Mobile Stage-Tinted Application Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((j) => {
              const req = (j.prep?.requiredSkills || []).length;
              const match = (j.prep?.matchingSkills || []).length;
              return (
                <div
                  key={j._id}
                  onClick={() => setPeekRecord({ type: 'job', id: j._id })}
                  className="p-4 rounded-[20px] space-y-2.5 cursor-pointer transition-transform active:scale-[0.99]"
                  style={{ backgroundColor: getJobSurface(j.status) }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[17px] font-semibold text-[var(--ink-primary)] leading-snug truncate">{j.title}</h3>
                      <div className="text-[13px] font-medium text-[var(--ink-secondary)] truncate mt-0.5">{j.company || 'Unlinked company'}</div>
                    </div>
                    <StatusBadge status={j.status} className="bg-[var(--bg-surface)]/80" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--ink-secondary)]">
                    <PriorityBadge priority={j.priority || 'Medium'} className="bg-[var(--bg-surface)]/75" />
                    {j.workMode && <span>{j.workMode}</span>}
                    {j.salaryRange && <span className="font-mono">{j.salaryRange}</span>}
                    {req > 0 && <span className="font-mono">{match}/{req} skills</span>}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5">
                    <div>
                      {j.deadline ? <DeadlineBadge date={j.deadline} compact /> : <span className="text-[12px] text-[var(--ink-secondary)]">{j.dateApplied ? `Applied ${formatDate(j.dateApplied)}` : relativeTime(j.updatedAt || j.createdAt)}</span>}
                    </div>
                    <div className="inline-flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <Link to={`/jobs/${j._id}`} className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--ink-primary)] hover:bg-white/60" title="Open prep page"><IconArrowUpRight className="w-4 h-4" /></Link>
                      <button type="button" onClick={(e) => handleDelete(e, j)} className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--danger-ink)] hover:bg-white/60" aria-label="Delete application"><IconTrash className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Editorial Table */}
          <div className="hidden md:block ed-card overflow-x-auto">
            <table className="nb-table">
              <thead>
                <tr>
                  <th onClick={() => toggleSort('name')} className="cursor-pointer hover:text-[var(--ink-primary)]">
                    <span className="inline-flex items-center gap-1">Position / Company <IconSort className="w-3 h-3" /></span>
                  </th>
                  {colVisible('category') && <th>Category</th>}
                  {colVisible('status') && <th onClick={() => toggleSort('status')} className="cursor-pointer hover:text-[var(--ink-primary)]">Status</th>}
                  {colVisible('priority') && <th onClick={() => toggleSort('priority')} className="cursor-pointer hover:text-[var(--ink-primary)]">Priority</th>}
                  {colVisible('mode') && <th>Mode / Comp</th>}
                  {colVisible('deadline') && <th onClick={() => toggleSort('deadline')} className="cursor-pointer hover:text-[var(--ink-primary)]">Deadline</th>}
                  {colVisible('skills') && <th>Skill Match</th>}
                  {colVisible('updated') && <th onClick={() => toggleSort('updated')} className="cursor-pointer hover:text-[var(--ink-primary)]">Updated</th>}
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((j) => {
                  const req = (j.prep?.requiredSkills || []).length;
                  const match = (j.prep?.matchingSkills || []).length;
                  return (
                    <tr key={j._id} onClick={() => setPeekRecord({ type: 'job', id: j._id })} className="cursor-pointer">
                      <td>
                        <div className="text-[15px] font-semibold text-[var(--ink-primary)]">{j.title}</div>
                        {j.companyId ? (
                          <Link to={`/companies/${j.companyId}`} onClick={(e) => e.stopPropagation()} className="text-[13px] font-medium text-[var(--pastel-blue-ink)] hover:underline">
                            {j.company}
                          </Link>
                        ) : (
                          <div className="text-[13px] text-[var(--ink-secondary)]">{j.company}</div>
                        )}
                      </td>
                      {colVisible('category') && <td className="text-[13px] text-[var(--ink-secondary)] whitespace-nowrap">{j.roleCategory || '—'}</td>}
                      {colVisible('status') && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <select
                            value={j.status}
                            onChange={(e) => {
                              updateJob(j._id, {
                                status: e.target.value,
                                ...(e.target.value === 'Applied' && !j.dateApplied ? { dateApplied: new Date().toISOString().split('T')[0] } : {}),
                              });
                              pushToast(`${j.company} → ${e.target.value}`, 'success');
                            }}
                            className="nb-select-inline"
                          >
                            {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                      )}
                      {colVisible('priority') && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <select value={j.priority || 'Medium'} onChange={(e) => updateJob(j._id, { priority: e.target.value })} className="nb-select-inline">
                            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                          </select>
                        </td>
                      )}
                      {colVisible('mode') && (
                        <td className="text-[13px] text-[var(--ink-secondary)] whitespace-nowrap">
                          <div>{j.workMode}</div>
                          {j.salaryRange && <div className="font-mono text-[11px] text-[var(--ink-faint)]">{j.salaryRange}</div>}
                        </td>
                      )}
                      {colVisible('deadline') && (
                        <td className="whitespace-nowrap">
                          {j.deadline ? <DeadlineBadge date={j.deadline} compact /> : <span className="text-[12px] text-[var(--ink-faint)]">{j.dateApplied ? `Applied ${formatDate(j.dateApplied)}` : '—'}</span>}
                        </td>
                      )}
                      {colVisible('skills') && (
                        <td className="font-mono text-[12px] whitespace-nowrap">
                          {req > 0 ? <span className={match === req ? 'text-[var(--pastel-sage-ink)]' : 'text-[var(--pastel-rose-ink)]'}>{match}/{req}</span> : '—'}
                        </td>
                      )}
                      {colVisible('updated') && <td className="font-mono text-[12px] text-[var(--ink-faint)] whitespace-nowrap">{relativeTime(j.updatedAt || j.createdAt)}</td>}
                      <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-0.5">
                          <Link to={`/jobs/${j._id}`} className="nb-btn-ghost w-8 h-8 px-0" title="Open prep page"><IconArrowUpRight className="w-4 h-4" /></Link>
                          <button type="button" onClick={(e) => handleDelete(e, j)} className="nb-btn-ghost w-8 h-8 px-0 hover:text-[var(--danger-ink)]"><IconTrash className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : view === 'kanban' ? (
        <div className="overflow-x-auto pb-4 no-scrollbar">
          <div className="flex gap-3 min-w-max items-start">
            {JOB_STATUSES.map((st) => {
              const items = filtered.filter((j) => j.status === st);
              return (
                <div key={st} className="w-64 shrink-0 rounded-[20px] bg-[var(--bg-surface-alt)] p-3 space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <StatusBadge status={st} />
                    <span className="font-mono text-[11px] text-[var(--ink-faint)]">{items.length}</span>
                  </div>
                  {items.map((j) => (
                    <div
                      key={j._id}
                      onClick={() => setPeekRecord({ type: 'job', id: j._id })}
                      className="ed-card p-3.5 cursor-pointer space-y-2 active:scale-[0.99] transition-transform"
                    >
                      <div className="text-[12px] font-medium text-[var(--pastel-blue-ink)]">{j.company}</div>
                      <div className="text-[15px] font-semibold text-[var(--ink-primary)] leading-snug">{j.title}</div>
                      <div className="flex items-center justify-between gap-1 pt-0.5">
                        <PriorityBadge priority={j.priority || 'Medium'} />
                        {j.deadline && <DeadlineBadge date={j.deadline} compact />}
                      </div>
                    </div>
                  ))}
                  {items.length === 0 && <div className="py-5 text-center text-[12px] text-[var(--ink-faint)]">Empty</div>}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="ed-card divide-y divide-[var(--border-light)] overflow-hidden">
          {filtered.map((j) => (
            <div key={j._id} onClick={() => setPeekRecord({ type: 'job', id: j._id })} className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--bg-surface-alt)] cursor-pointer transition-colors">
              <div className="flex items-center gap-3 min-w-0">
                <PriorityBadge priority={j.priority || 'Medium'} />
                <span className="text-[13px] font-medium text-[var(--pastel-blue-ink)] w-24 shrink-0 truncate">{j.company}</span>
                <span className="text-[14px] font-semibold text-[var(--ink-primary)] truncate">{j.title}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {j.deadline && <span className="hidden sm:inline"><DeadlineBadge date={j.deadline} compact /></span>}
                <StatusBadge status={j.status} />
                <Link to={`/jobs/${j._id}`} onClick={(e) => e.stopPropagation()} className="text-[var(--ink-faint)] hover:text-[var(--ink-primary)]"><IconArrowUpRight className="w-4 h-4" /></Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
