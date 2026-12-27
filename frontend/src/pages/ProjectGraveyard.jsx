import { useState, useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import {
  PROJECT_STATUSES,
  PROJECT_CATEGORIES,
  PRIORITIES,
  getPriorityRank,
  normalizeProjectStatus,
  formatDate,
  relativeTime,
} from '../types/constants';
import PageHeader from '../Components/ui/PageHeader';
import CategoryBadge from '../Components/ui/CategoryBadge';
import StatusBadge from '../Components/ui/StatusBadge';
import PriorityBadge from '../Components/ui/PriorityBadge';
import EmptyState from '../Components/ui/EmptyState';
import { ViewSwitcher, ColumnToggle } from '../Components/ui/TableControls';
import { IconPlus, IconSearch, IconTable, IconGrid, IconBoard, IconGrave, IconSort, IconArrowUpRight, IconTrash } from '../Components/ui/Icons';

const COLUMNS = [
  { id: 'name', label: 'Project', locked: true },
  { id: 'category', label: 'Category' },
  { id: 'status', label: 'Status' },
  { id: 'priority', label: 'Priority' },
  { id: 'date', label: 'Start Date' },
  { id: 'skills', label: 'Skills' },
  { id: 'updated', label: 'Updated' },
];

function getProjectSurface(status, idx) {
  if (status === 'Abandoned') return 'var(--pastel-rose)';
  if (status === 'Archived') return 'var(--bg-surface-alt)';
  if (status === 'Completed') return 'var(--pastel-sage)';
  return idx % 2 === 0 ? 'var(--pastel-lavender)' : 'var(--pastel-blue)';
}

export default function ProjectGraveyard() {
  const { projects, viewPrefs, saveViewPref, openQuickAdd, setPeekRecord, updateProject, deleteProject, confirm, pushToast } = useArchive();
  const view = viewPrefs.projects || 'table';
  const setView = (v) => saveViewPref('projects', v);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [catFilter, setCatFilter] = useState('All');
  const [sortField, setSortField] = useState('updated');
  const [sortDir, setSortDir] = useState('desc');
  const [visibleCols, setVisibleCols] = useState({});

  const toggleSort = (f) => {
    if (sortField === f) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortField(f); setSortDir('asc'); }
  };

  const filtered = useMemo(() => {
    let list = projects.map((p) => ({ ...p, status: normalizeProjectStatus(p.status), priority: p.priority || 'Medium' }));
    if (statusFilter !== 'All') list = list.filter((p) => p.status === statusFilter);
    if (catFilter !== 'All') list = list.filter((p) => (p.category || p.type) === catFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.name?.toLowerCase().includes(q) || p.shortDescription?.toLowerCase().includes(q) || (p.skillLinks || []).some((s) => s.name.toLowerCase().includes(q)));
    }
    const dir = sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortField === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortField === 'status') return (PROJECT_STATUSES.indexOf(a.status) - PROJECT_STATUSES.indexOf(b.status)) * dir;
      if (sortField === 'priority') return (getPriorityRank(a.priority) - getPriorityRank(b.priority)) * dir;
      if (sortField === 'date') return ((a.startDate || '').localeCompare(b.startDate || '')) * dir;
      return (new Date(a.updatedAt || a.createdAt || 0) - new Date(b.updatedAt || b.createdAt || 0)) * dir;
    });
    return list;
  }, [projects, statusFilter, catFilter, search, sortField, sortDir]);

  const colVisible = (id) => visibleCols[id] !== false;

  const handleDelete = async (e, p) => {
    e.stopPropagation();
    if (await confirm({ title: `Delete "${p.name}"?`, message: 'Remove this project permanently.', confirmLabel: 'Delete' })) await deleteProject(p._id);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-5 pb-6 sm:py-7 space-y-5">
      <PageHeader
        icon={IconGrave}
        title="Projects"
        count={filtered.length}
        countTone="lavender"
        subtitle="Documented builds, experiments, and post-mortems"
        actions={
          <>
            <ViewSwitcher
              views={[
                { id: 'table', label: 'Table', icon: IconTable },
                { id: 'grid', label: 'Grid', icon: IconGrid },
                { id: 'board', label: 'Board', icon: IconBoard },
              ]}
              active={view}
              onChange={setView}
            />
            {view === 'table' && (
              <ColumnToggle columns={COLUMNS} visible={visibleCols} onToggle={(id) => setVisibleCols((p) => ({ ...p, [id]: p[id] === false ? true : false }))} />
            )}
            <button type="button" onClick={() => openQuickAdd('project')} className="nb-btn-primary">
              <IconPlus className="w-3.5 h-3.5" /> New Project
            </button>
          </>
        }
      />

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-4 h-4 text-[var(--ink-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter projects..." className="nb-input pl-9" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="nb-input w-auto text-[13px]">
          <option value="All">Status: All</option>
          {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="nb-input w-auto text-[13px]">
          <option value="All">Category: All</option>
          {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IconGrave className="w-6 h-6" />}
          tone="lavender"
          title="Nothing buried here yet"
          message="Log your first build, experiment, or unfinished prototype."
          actionLabel="New Project"
          onAction={() => openQuickAdd('project')}
        />
      ) : view === 'table' ? (
        <>
          {/* Mobile Alternating Pastel Project Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((p, idx) => {
              const skillsList = p.skillLinks?.length ? p.skillLinks.map((s) => s.name) : p.technologies || [];
              return (
                <div
                  key={p._id}
                  onClick={() => setPeekRecord({ type: 'project', id: p._id })}
                  className="p-4 rounded-[20px] space-y-2.5 cursor-pointer transition-transform active:scale-[0.99]"
                  style={{ backgroundColor: getProjectSurface(p.status, idx) }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[17px] font-semibold text-[var(--ink-primary)] leading-snug truncate">{p.name}</h3>
                      <div className="flex items-center gap-1.5 mt-1">
                        <CategoryBadge tone="surface">{p.category || p.type}</CategoryBadge>
                        <span className="text-[12px] text-[var(--ink-secondary)]">
                          {p.startDate ? formatDate(p.startDate) : p.year || '—'}
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={p.status} className="bg-[var(--bg-surface)]/80" />
                  </div>
                  {p.shortDescription && (
                    <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed line-clamp-2">{p.shortDescription}</p>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5">
                    <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
                      <PriorityBadge priority={p.priority} className="bg-[var(--bg-surface)]/75" />
                      {skillsList.slice(0, 2).map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded-full bg-[var(--bg-surface)]/70 text-[11px] font-medium text-[var(--ink-secondary)] truncate">{s}</span>
                      ))}
                    </div>
                    <div className="inline-flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <Link to={`/project/${p.slug}`} className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--ink-primary)] hover:bg-white/60" title="Open page"><IconArrowUpRight className="w-4 h-4" /></Link>
                      <button type="button" onClick={(e) => handleDelete(e, p)} className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--danger-ink)] hover:bg-white/60" aria-label="Delete project"><IconTrash className="w-4 h-4" /></button>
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
                  <th onClick={() => toggleSort('name')} className="cursor-pointer hover:text-[var(--ink-primary)]"><span className="inline-flex items-center gap-1">Project <IconSort className="w-3 h-3" /></span></th>
                  {colVisible('category') && <th>Category</th>}
                  {colVisible('status') && <th onClick={() => toggleSort('status')} className="cursor-pointer hover:text-[var(--ink-primary)]">Status</th>}
                  {colVisible('priority') && <th onClick={() => toggleSort('priority')} className="cursor-pointer hover:text-[var(--ink-primary)]">Priority</th>}
                  {colVisible('date') && <th onClick={() => toggleSort('date')} className="cursor-pointer hover:text-[var(--ink-primary)]">Start Date</th>}
                  {colVisible('skills') && <th>Skills</th>}
                  {colVisible('updated') && <th onClick={() => toggleSort('updated')} className="cursor-pointer hover:text-[var(--ink-primary)]">Updated</th>}
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const skillsList = p.skillLinks?.length ? p.skillLinks.map((s) => s.name) : p.technologies || [];
                  return (
                    <tr key={p._id} onClick={() => setPeekRecord({ type: 'project', id: p._id })} className="cursor-pointer">
                      <td>
                        <div className="text-[15px] font-semibold text-[var(--ink-primary)]">{p.name}</div>
                        <div className="text-[13px] text-[var(--ink-secondary)] truncate max-w-[280px]">{p.shortDescription}</div>
                      </td>
                      {colVisible('category') && <td className="whitespace-nowrap"><CategoryBadge tone="lavender">{p.category || p.type}</CategoryBadge></td>}
                      {colVisible('status') && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <select value={p.status} onChange={(e) => { updateProject(p._id, { status: e.target.value }); pushToast(`${p.name} → ${e.target.value}`, 'success'); }} className="nb-select-inline">
                            {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                      )}
                      {colVisible('priority') && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <select value={p.priority} onChange={(e) => updateProject(p._id, { priority: e.target.value })} className="nb-select-inline">
                            {PRIORITIES.map((pr) => <option key={pr} value={pr}>{pr}</option>)}
                          </select>
                        </td>
                      )}
                      {colVisible('date') && <td className="font-mono text-[12px] text-[var(--ink-secondary)] whitespace-nowrap">{p.startDate ? formatDate(p.startDate) : p.year || '—'}</td>}
                      {colVisible('skills') && (
                        <td>
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {skillsList.slice(0, 2).map((s) => <span key={s} className="px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[11px] text-[var(--ink-secondary)]">{s}</span>)}
                            {skillsList.length > 2 && <span className="text-[11px] font-mono text-[var(--ink-faint)]">+{skillsList.length - 2}</span>}
                          </div>
                        </td>
                      )}
                      {colVisible('updated') && <td className="font-mono text-[12px] text-[var(--ink-faint)] whitespace-nowrap">{relativeTime(p.updatedAt || p.createdAt)}</td>}
                      <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-0.5">
                          <Link to={`/project/${p.slug}`} className="nb-btn-ghost w-8 h-8 px-0" title="Open page"><IconArrowUpRight className="w-4 h-4" /></Link>
                          <button type="button" onClick={(e) => handleDelete(e, p)} className="nb-btn-ghost w-8 h-8 px-0 hover:text-[var(--danger-ink)]"><IconTrash className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p, idx) => {
            const filled = Object.values(p.docs || {}).filter((v) => v?.trim()).length;
            return (
              <Link
                key={p._id}
                to={`/project/${p.slug}`}
                className="p-5 rounded-[20px] transition-transform hover:-translate-y-0.5 active:scale-[0.99] flex flex-col gap-3"
                style={{ backgroundColor: getProjectSurface(p.status, idx) }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-semibold text-[var(--ink-primary)] leading-snug truncate">{p.name}</h3>
                    <div className="text-[12px] text-[var(--ink-secondary)] mt-0.5">{p.category} · {p.year || '—'}</div>
                  </div>
                  <StatusBadge status={p.status} className="bg-[var(--bg-surface)]/80" />
                </div>
                <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed line-clamp-2 flex-1">{p.shortDescription}</p>
                <div className="pt-2.5 border-t border-black/5 flex items-center justify-between text-[12px] font-mono text-[var(--ink-secondary)]">
                  <PriorityBadge priority={p.priority} className="bg-[var(--bg-surface)]/75" />
                  <span>{filled}/9 docs</span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto pb-4 no-scrollbar">
          <div className="flex gap-3 min-w-max items-start">
            {PROJECT_STATUSES.map((st) => {
              const items = filtered.filter((p) => p.status === st);
              return (
                <div key={st} className="w-64 shrink-0 rounded-[20px] bg-[var(--bg-surface-alt)] p-3 space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <StatusBadge status={st} />
                    <span className="font-mono text-[11px] text-[var(--ink-faint)]">{items.length}</span>
                  </div>
                  {items.map((p) => (
                    <div key={p._id} onClick={() => setPeekRecord({ type: 'project', id: p._id })} className="ed-card p-3.5 cursor-pointer space-y-2 active:scale-[0.99] transition-transform">
                      <div className="text-[15px] font-semibold text-[var(--ink-primary)] leading-snug">{p.name}</div>
                      <p className="text-[13px] text-[var(--ink-secondary)] line-clamp-2">{p.shortDescription}</p>
                      <PriorityBadge priority={p.priority} />
                    </div>
                  ))}
                  {items.length === 0 && <div className="py-5 text-center text-[12px] text-[var(--ink-faint)]">Empty</div>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
