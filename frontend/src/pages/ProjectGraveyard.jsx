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
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#1c1c1a] tracking-tight flex items-center gap-2">
            <IconGrave className="w-4 h-4 text-[#52524c]" />
            Projects
            <span className="font-mono text-xs font-normal text-[#84847c]">{filtered.length}</span>
          </h1>
          <p className="text-xs text-[#787870]">Documented builds, experiments, and post-mortems</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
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
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-3.5 h-3.5 text-[#9a9a92] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter projects..." className="nb-input pl-8 h-8" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="nb-input w-auto h-8 text-xs">
          <option value="All">Status: All</option>
          {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="nb-input w-auto h-8 text-xs">
          <option value="All">Category: All</option>
          {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<IconGrave className="w-8 h-8" />} title="No projects yet" message="Add a project to document architecture, challenges, and skill growth." actionLabel="New Project" onAction={() => openQuickAdd('project')} />
      ) : view === 'table' ? (
        <>
          {/* Mobile Compact Project Cards */}
          <div className="md:hidden space-y-2.5">
            {filtered.map((p) => {
              const skillsList = p.skillLinks?.length ? p.skillLinks.map((s) => s.name) : p.technologies || [];
              return (
                <div
                  key={p._id}
                  onClick={() => setPeekRecord({ type: 'project', id: p._id })}
                  className="p-3.5 rounded-xl border border-[#e8e8e3] bg-white active:bg-[#fafaf8] space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1c1c1a] truncate">{p.name}</div>
                      <div className="text-[11px] text-[#7c7c74]">{p.category || p.type}{p.startDate ? ` · ${formatDate(p.startDate)}` : p.year ? ` · ${p.year}` : ''}</div>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                  {p.shortDescription && (
                    <p className="text-xs text-[#5c5c56] line-clamp-2">{p.shortDescription}</p>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f2f2ee]">
                    <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
                      <PriorityBadge priority={p.priority} />
                      {skillsList.slice(0, 2).map((s) => (
                        <span key={s} className="px-1.5 py-0.5 rounded bg-[#f4f4f1] border border-[#e5e5e0] text-[10px] text-[#40403b] truncate">{s}</span>
                      ))}
                    </div>
                    <div className="inline-flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <Link to={`/project/${p.slug}`} className="w-9 h-9 flex items-center justify-center rounded-md text-[#52524c] hover:bg-[#f2f2ee]" title="Open page"><IconArrowUpRight className="w-4 h-4" /></Link>
                      <button type="button" onClick={(e) => handleDelete(e, p)} className="w-9 h-9 flex items-center justify-center rounded-md text-[#787870] hover:text-[#9f2d3f] hover:bg-[#fff1f2]" aria-label="Delete project"><IconTrash className="w-4 h-4" /></button>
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
                <th onClick={() => toggleSort('name')} className="cursor-pointer hover:text-[#1c1c1a]"><span className="inline-flex items-center gap-1">Name <IconSort className="w-3 h-3" /></span></th>
                {colVisible('category') && <th>Category</th>}
                {colVisible('status') && <th onClick={() => toggleSort('status')} className="cursor-pointer hover:text-[#1c1c1a]">Status</th>}
                {colVisible('priority') && <th onClick={() => toggleSort('priority')} className="cursor-pointer hover:text-[#1c1c1a]">Priority</th>}
                {colVisible('date') && <th onClick={() => toggleSort('date')} className="cursor-pointer hover:text-[#1c1c1a]">Start Date</th>}
                {colVisible('skills') && <th>Skills</th>}
                {colVisible('updated') && <th onClick={() => toggleSort('updated')} className="cursor-pointer hover:text-[#1c1c1a]">Updated</th>}
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const skillsList = p.skillLinks?.length ? p.skillLinks.map((s) => s.name) : p.technologies || [];
                return (
                  <tr key={p._id} onClick={() => setPeekRecord({ type: 'project', id: p._id })} className="cursor-pointer">
                    <td>
                      <div className="font-medium text-[#1c1c1a]">{p.name}</div>
                      <div className="text-[11px] text-[#7c7c74] truncate max-w-[260px]">{p.shortDescription}</div>
                    </td>
                    {colVisible('category') && <td className="text-xs text-[#66665f] whitespace-nowrap">{p.category || p.type}</td>}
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
                    {colVisible('date') && <td className="font-mono text-[11px] text-[#7c7c74] whitespace-nowrap">{p.startDate ? formatDate(p.startDate) : p.year || '—'}</td>}
                    {colVisible('skills') && (
                      <td>
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {skillsList.slice(0, 2).map((s) => <span key={s} className="px-1.5 py-0.5 rounded bg-[#f4f4f1] border border-[#e5e5e0] text-[10px] text-[#40403b]">{s}</span>)}
                          {skillsList.length > 2 && <span className="text-[10px] font-mono text-[#8c8c84]">+{skillsList.length - 2}</span>}
                        </div>
                      </td>
                    )}
                    {colVisible('updated') && <td className="font-mono text-[11px] text-[#84847c] whitespace-nowrap">{relativeTime(p.updatedAt || p.createdAt)}</td>}
                    <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-0.5">
                        <Link to={`/project/${p.slug}`} className="nb-btn-ghost h-7 px-1.5" title="Open page"><IconArrowUpRight className="w-3.5 h-3.5" /></Link>
                        <button type="button" onClick={(e) => handleDelete(e, p)} className="nb-btn-ghost h-7 px-1.5 hover:text-[#9f2d3f]"><IconTrash className="w-3.5 h-3.5" /></button>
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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map((p) => {
            const filled = Object.values(p.docs || {}).filter((v) => v?.trim()).length;
            return (
              <Link key={p._id} to={`/project/${p.slug}`} className="p-4 rounded-lg border border-[#e8e8e3] bg-white hover:border-[#c6c6be] transition-colors flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[#1c1c1a]">{p.name}</div>
                    <div className="text-[11px] text-[#7c7c74]">{p.category} · {p.year || '—'}</div>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
                <p className="text-xs text-[#5c5c56] line-clamp-2 flex-1">{p.shortDescription}</p>
                <div className="pt-2 border-t border-[#f0f0ec] flex items-center justify-between text-[11px] font-mono text-[#84847c]">
                  <PriorityBadge priority={p.priority} />
                  <span>{filled}/9 docs</span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-2.5 min-w-max items-start">
            {PROJECT_STATUSES.map((st) => {
              const items = filtered.filter((p) => p.status === st);
              return (
                <div key={st} className="w-60 shrink-0 rounded-lg border border-[#e8e8e3] bg-[#fafaf8] p-2 space-y-2">
                  <div className="flex items-center justify-between px-1 py-0.5">
                    <span className="text-[11px] font-medium text-[#40403b]">{st}</span>
                    <span className="font-mono text-[10px] text-[#8c8c84]">{items.length}</span>
                  </div>
                  {items.map((p) => (
                    <div key={p._id} onClick={() => setPeekRecord({ type: 'project', id: p._id })} className="p-2.5 rounded-md border border-[#e5e5e0] bg-white hover:border-[#c6c6be] cursor-pointer space-y-1.5">
                      <div className="text-[13px] font-medium text-[#1c1c1a]">{p.name}</div>
                      <p className="text-[11px] text-[#7c7c74] line-clamp-2">{p.shortDescription}</p>
                      <PriorityBadge priority={p.priority} />
                    </div>
                  ))}
                  {items.length === 0 && <div className="py-3 text-center text-[10px] text-[#a0a098]">Empty</div>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
