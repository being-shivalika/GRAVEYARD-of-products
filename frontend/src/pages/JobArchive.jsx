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
  { id: 'all', label: 'All Applications' },
  { id: 'active', label: 'Active Applications' },
  { id: 'inProgress', label: 'Applications in Progress' },
  { id: 'deadlines', label: 'Upcoming Deadlines' },
  { id: 'interviews', label: 'Interview Pipeline' },
  { id: 'results', label: 'Offers and Results' },
];

const COLUMNS = [
  { id: 'name', label: 'Position / Company', locked: true },
  { id: 'category', label: 'Role Category' },
  { id: 'status', label: 'Status' },
  { id: 'priority', label: 'Priority' },
  { id: 'mode', label: 'Mode / Stipend' },
  { id: 'deadline', label: 'Deadline' },
  { id: 'skills', label: 'Skill Match' },
  { id: 'updated', label: 'Updated' },
];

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
    <div className="max-w-[1500px] mx-auto px-4 sm:px-6 py-5 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#1c1c1a] tracking-tight flex items-center gap-2">
            <IconVampire className="w-4 h-4 text-[#52524c]" />
            Job Applications
            <span className="font-mono text-xs font-normal text-[#84847c]">{filtered.length}</span>
          </h1>
          <p className="text-xs text-[#787870]">Opportunity Tracker · 11-stage pipeline linked to {companies.length} companies</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <ViewSwitcher
            views={[
              { id: 'table', label: 'Table', icon: IconTable },
              { id: 'kanban', label: 'Pipeline', icon: IconBoard },
              { id: 'compact', label: 'Compact', icon: IconList },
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
        </div>
      </header>

      {/* Saved Database Views */}
      <div className="flex items-center gap-1 border-b border-[#ecece7] pb-2 overflow-x-auto no-scrollbar flex-nowrap">
        {SAVED_VIEWS.map((sv) => {
          const count = jobs.filter((j) => matchSavedView(j, sv.id)).length;
          return (
            <button
              key={sv.id}
              type="button"
              onClick={() => setSavedView(sv.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                savedView === sv.id ? 'bg-[#efefec] text-[#1c1c1a]' : 'text-[#73736b] hover:text-[#1c1c1a] hover:bg-[#f7f7f4]'
              }`}
            >
              {sv.label} <span className="font-mono text-[10px] text-[#96968e] ml-0.5">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-3.5 h-3.5 text-[#9a9a92] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search roles, companies, skills..." className="nb-input pl-8 h-8" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="nb-input w-auto h-8 text-xs">
          <option value="All">Status: All</option>
          {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} className="nb-input w-auto h-8 text-xs">
          <option value="All">Mode: All</option>
          <option value="Remote">Remote</option>
          <option value="Hybrid">Hybrid</option>
          <option value="On-site">On-site</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IconVampire className="w-8 h-8" />}
          title="No applications in this view"
          message="Track roles linked to companies and prepare in the 14-section workspace."
          actionLabel="New Application"
          onAction={() => openQuickAdd('job')}
        />
      ) : view === 'table' ? (
        <>
          {/* Mobile Application Cards */}
          <div className="md:hidden space-y-2.5">
            {filtered.map((j) => {
              const req = (j.prep?.requiredSkills || []).length;
              const match = (j.prep?.matchingSkills || []).length;
              return (
                <div
                  key={j._id}
                  onClick={() => setPeekRecord({ type: 'job', id: j._id })}
                  className="p-3.5 rounded-xl border border-[#e8e8e3] bg-white active:bg-[#fafaf8] space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1c1c1a] truncate">{j.title}</div>
                      <div className="text-xs text-[#2563eb] truncate">{j.company || 'Unlinked company'}</div>
                    </div>
                    <StatusBadge status={j.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#66665f]">
                    <PriorityBadge priority={j.priority || 'Medium'} />
                    {j.workMode && <span>{j.workMode}</span>}
                    {j.salaryRange && <span className="font-mono">{j.salaryRange}</span>}
                    {req > 0 && <span className={`font-mono ${match === req ? 'text-[#166534]' : 'text-[#9f1239]'}`}>{match}/{req} skills</span>}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f2f2ee]">
                    <div>
                      {j.deadline ? <DeadlineBadge date={j.deadline} compact /> : <span className="text-[11px] text-[#8a8a82]">{j.dateApplied ? `Applied ${formatDate(j.dateApplied)}` : relativeTime(j.updatedAt || j.createdAt)}</span>}
                    </div>
                    <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <Link to={`/jobs/${j._id}`} className="w-9 h-9 flex items-center justify-center rounded-md text-[#52524c] hover:bg-[#f2f2ee]" title="Open prep page"><IconArrowUpRight className="w-4 h-4" /></Link>
                      <button type="button" onClick={(e) => handleDelete(e, j)} className="w-9 h-9 flex items-center justify-center rounded-md text-[#787870] hover:text-[#9f2d3f] hover:bg-[#fff1f2]" aria-label="Delete application"><IconTrash className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-lg border border-[#e8e8e3] bg-white overflow-x-auto">
          <table className="nb-table">
            <thead>
              <tr>
                <th onClick={() => toggleSort('name')} className="cursor-pointer hover:text-[#1c1c1a]">
                  <span className="inline-flex items-center gap-1">Position / Company <IconSort className="w-3 h-3" /></span>
                </th>
                {colVisible('category') && <th>Category</th>}
                {colVisible('status') && <th onClick={() => toggleSort('status')} className="cursor-pointer hover:text-[#1c1c1a]">Status</th>}
                {colVisible('priority') && <th onClick={() => toggleSort('priority')} className="cursor-pointer hover:text-[#1c1c1a]">Priority</th>}
                {colVisible('mode') && <th>Mode / Comp</th>}
                {colVisible('deadline') && <th onClick={() => toggleSort('deadline')} className="cursor-pointer hover:text-[#1c1c1a]">Deadline</th>}
                {colVisible('skills') && <th>Skill Match</th>}
                {colVisible('updated') && <th onClick={() => toggleSort('updated')} className="cursor-pointer hover:text-[#1c1c1a]">Updated</th>}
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
                      <div className="font-medium text-[#1c1c1a]">{j.title}</div>
                      {j.companyId ? (
                        <Link to={`/companies/${j.companyId}`} onClick={(e) => e.stopPropagation()} className="text-[11px] text-[#2563eb] hover:underline">
                          {j.company}
                        </Link>
                      ) : (
                        <div className="text-[11px] text-[#7c7c74]">{j.company}</div>
                      )}
                    </td>
                    {colVisible('category') && <td className="text-xs text-[#66665f] whitespace-nowrap">{j.roleCategory || '—'}</td>}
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
                      <td className="text-xs text-[#5c5c56] whitespace-nowrap">
                        <div>{j.workMode}</div>
                        {j.salaryRange && <div className="font-mono text-[10px] text-[#84847c]">{j.salaryRange}</div>}
                      </td>
                    )}
                    {colVisible('deadline') && (
                      <td className="whitespace-nowrap">
                        {j.deadline ? <DeadlineBadge date={j.deadline} compact /> : <span className="text-xs text-[#9b9b93]">{j.dateApplied ? `Applied ${formatDate(j.dateApplied)}` : '—'}</span>}
                      </td>
                    )}
                    {colVisible('skills') && (
                      <td className="font-mono text-[11px] whitespace-nowrap">
                        {req > 0 ? <span className={match === req ? 'text-[#166534]' : 'text-[#9f1239]'}>{match}/{req}</span> : '—'}
                      </td>
                    )}
                    {colVisible('updated') && <td className="font-mono text-[11px] text-[#84847c] whitespace-nowrap">{relativeTime(j.updatedAt || j.createdAt)}</td>}
                    <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-0.5">
                        <Link to={`/jobs/${j._id}`} className="nb-btn-ghost h-7 px-1.5" title="Open prep page"><IconArrowUpRight className="w-3.5 h-3.5" /></Link>
                        <button type="button" onClick={(e) => handleDelete(e, j)} className="nb-btn-ghost h-7 px-1.5 hover:text-[#9f2d3f]"><IconTrash className="w-3.5 h-3.5" /></button>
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
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-2.5 min-w-max items-start">
            {JOB_STATUSES.map((st) => {
              const items = filtered.filter((j) => j.status === st);
              return (
                <div key={st} className="w-60 shrink-0 rounded-lg border border-[#e8e8e3] bg-[#fafaf8] p-2 space-y-2">
                  <div className="flex items-center justify-between px-1 py-0.5">
                    <span className="text-[11px] font-medium text-[#40403b] truncate">{st}</span>
                    <span className="font-mono text-[10px] text-[#8c8c84]">{items.length}</span>
                  </div>
                  {items.map((j) => (
                    <div
                      key={j._id}
                      onClick={() => setPeekRecord({ type: 'job', id: j._id })}
                      className="p-2.5 rounded-md border border-[#e5e5e0] bg-white hover:border-[#c6c6be] cursor-pointer space-y-1.5"
                    >
                      <div className="text-[10px] font-medium text-[#2563eb]">{j.company}</div>
                      <div className="text-[13px] font-medium text-[#1c1c1a] leading-snug">{j.title}</div>
                      <div className="flex items-center justify-between gap-1 pt-0.5">
                        <PriorityBadge priority={j.priority || 'Medium'} />
                        {j.deadline && <DeadlineBadge date={j.deadline} compact />}
                      </div>
                    </div>
                  ))}
                  {items.length === 0 && <div className="py-3 text-center text-[10px] text-[#a0a098]">Empty</div>}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-[#e8e8e3] bg-white divide-y divide-[#f0f0ec]">
          {filtered.map((j) => (
            <div key={j._id} onClick={() => setPeekRecord({ type: 'job', id: j._id })} className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#fafaf8] cursor-pointer">
              <div className="flex items-center gap-3 min-w-0">
                <PriorityBadge priority={j.priority || 'Medium'} />
                <span className="text-xs font-medium text-[#2563eb] w-24 shrink-0 truncate">{j.company}</span>
                <span className="text-[13px] text-[#1c1c1a] truncate">{j.title}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {j.deadline && <span className="hidden sm:inline"><DeadlineBadge date={j.deadline} compact /></span>}
                <StatusBadge status={j.status} />
                <Link to={`/jobs/${j._id}`} onClick={(e) => e.stopPropagation()} className="text-[#8a8a82] hover:text-[#1c1c1a]"><IconArrowUpRight className="w-3.5 h-3.5" /></Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
