import { useState, useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { OPPORTUNITY_STATUSES, OPPORTUNITY_CATEGORIES, PRIORITIES, getPriorityRank, daysUntil, formatDate, relativeTime } from '../types/constants';
import StatusBadge from '../Components/ui/StatusBadge';
import PriorityBadge from '../Components/ui/PriorityBadge';
import DeadlineBadge from '../Components/ui/DeadlineBadge';
import EmptyState from '../Components/ui/EmptyState';
import { ViewSwitcher } from '../Components/ui/TableControls';
import { IconPlus, IconSearch, IconTable, IconCalendar, IconBoard, IconLantern, IconArrowUpRight, IconTrash } from '../Components/ui/Icons';

export default function OpportunityHunt() {
  const { opportunities, viewPrefs, saveViewPref, openQuickAdd, setPeekRecord, updateOpportunity, deleteOpportunity, confirm, pushToast } = useArchive();
  const view = viewPrefs.opportunities || 'table';
  const setView = (v) => saveViewPref('opportunities', v);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [catFilter, setCatFilter] = useState('All');

  const filtered = useMemo(() => {
    let list = opportunities.map((o) => ({ ...o, priority: o.priority || 'Medium' }));
    if (statusFilter !== 'All') list = list.filter((o) => o.status === statusFilter);
    if (catFilter !== 'All') list = list.filter((o) => o.category === catFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((o) => o.name?.toLowerCase().includes(q) || o.organization?.toLowerCase().includes(q) || o.category?.toLowerCase().includes(q));
    }
    return list.sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999') || getPriorityRank(b.priority) - getPriorityRank(a.priority));
  }, [opportunities, statusFilter, catFilter, search]);

  const deadlineGroups = useMemo(() => {
    const groups = [{ label: 'Overdue / Today', items: [] }, { label: 'Next 7 Days', items: [] }, { label: 'Next 30 Days', items: [] }, { label: 'Later / Open', items: [] }];
    filtered.forEach((o) => {
      const d = daysUntil(o.deadline);
      if (d === null || d > 30) groups[3].items.push(o);
      else if (d <= 0) groups[0].items.push(o);
      else if (d <= 7) groups[1].items.push(o);
      else groups[2].items.push(o);
    });
    return groups;
  }, [filtered]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#1c1c1a] tracking-tight flex items-center gap-2">
            <IconLantern className="w-4 h-4 text-[#52524c]" /> Opportunities
            <span className="font-mono text-xs font-normal text-[#84847c]">{filtered.length}</span>
          </h1>
          <p className="text-xs text-[#787870]">Hackathons, fellowships, research programs, grants, and scholarships</p>
        </div>
        <div className="flex items-center gap-2">
          <ViewSwitcher views={[{ id: 'table', label: 'Table', icon: IconTable }, { id: 'deadline', label: 'Deadlines', icon: IconCalendar }, { id: 'board', label: 'Board', icon: IconBoard }]} active={view} onChange={setView} />
          <button type="button" onClick={() => openQuickAdd('opportunity')} className="nb-btn-primary"><IconPlus className="w-3.5 h-3.5" /> Add Opportunity</button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-3.5 h-3.5 text-[#9a9a92] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search opportunities..." className="nb-input pl-8 h-8" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="nb-input w-auto h-8 text-xs">
          <option value="All">Status: All</option>
          {OPPORTUNITY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="nb-input w-auto h-8 text-xs">
          <option value="All">Category: All</option>
          {OPPORTUNITY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<IconLantern className="w-8 h-8" />} title="No opportunities tracked" message="Track fellowships, hackathons, grants, and deadlines." actionLabel="Add Opportunity" onAction={() => openQuickAdd('opportunity')} />
      ) : view === 'table' ? (
        <>
          {/* Mobile Opportunity Cards */}
          <div className="md:hidden space-y-2.5">
            {filtered.map((o) => (
              <div
                key={o._id}
                onClick={() => setPeekRecord({ type: 'opportunity', id: o._id })}
                className="p-3.5 rounded-xl border border-[#e8e8e3] bg-white active:bg-[#fafaf8] space-y-2.5 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#1c1c1a] truncate">{o.name}</div>
                    <div className="text-[11px] text-[#7c7c74] truncate">{o.organization} · {o.category}</div>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <PriorityBadge priority={o.priority} />
                  {o.reward && <span className="font-mono text-[#5c5c56]">{o.reward}</span>}
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f2f2ee]">
                  <div>{o.deadline ? <DeadlineBadge date={o.deadline} compact /> : <span className="text-[11px] text-[#8a8a82]">{relativeTime(o.updatedAt || o.createdAt)}</span>}</div>
                  <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <Link to={`/opportunities/${o._id}`} className="w-9 h-9 flex items-center justify-center rounded-md text-[#52524c] hover:bg-[#f2f2ee]"><IconArrowUpRight className="w-4 h-4" /></Link>
                    <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${o.name}"?`, message: 'Remove permanently.', confirmLabel: 'Delete' })) await deleteOpportunity(o._id); }} className="w-9 h-9 flex items-center justify-center rounded-md text-[#787870] hover:text-[#9f2d3f] hover:bg-[#fff1f2]" aria-label="Delete opportunity"><IconTrash className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block rounded-lg border border-[#e8e8e3] bg-white overflow-x-auto">
          <table className="nb-table">
            <thead>
              <tr><th>Opportunity</th><th>Category</th><th>Status</th><th>Priority</th><th>Deadline</th><th>Reward</th><th>Updated</th><th className="text-right">Actions</th></tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o._id} onClick={() => setPeekRecord({ type: 'opportunity', id: o._id })} className="cursor-pointer">
                  <td><div className="font-medium text-[#1c1c1a]">{o.name}</div><div className="text-[11px] text-[#7c7c74]">{o.organization}</div></td>
                  <td className="text-xs text-[#66665f] whitespace-nowrap">{o.category}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <select value={o.status} onChange={(e) => { updateOpportunity(o._id, { status: e.target.value }); pushToast(`${o.name} → ${e.target.value}`, 'success'); }} className="nb-select-inline">
                      {OPPORTUNITY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <select value={o.priority} onChange={(e) => updateOpportunity(o._id, { priority: e.target.value })} className="nb-select-inline">
                      {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </td>
                  <td className="whitespace-nowrap">{o.deadline ? <DeadlineBadge date={o.deadline} compact /> : '—'}</td>
                  <td className="font-mono text-[11px] text-[#5c5c56] whitespace-nowrap">{o.reward || '—'}</td>
                  <td className="font-mono text-[11px] text-[#84847c] whitespace-nowrap">{relativeTime(o.updatedAt || o.createdAt)}</td>
                  <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex items-center gap-0.5">
                      <Link to={`/opportunities/${o._id}`} className="nb-btn-ghost h-7 px-1.5"><IconArrowUpRight className="w-3.5 h-3.5" /></Link>
                      <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${o.name}"?`, message: 'Remove permanently.', confirmLabel: 'Delete' })) await deleteOpportunity(o._id); }} className="nb-btn-ghost h-7 px-1.5 hover:text-[#9f2d3f]"><IconTrash className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </>
      ) : view === 'deadline' ? (
        <div className="space-y-4">
          {deadlineGroups.map((g) => g.items.length > 0 && (
            <section key={g.label} className="space-y-1.5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#787870]">{g.label} ({g.items.length})</div>
              <div className="rounded-lg border border-[#e8e8e3] bg-white divide-y divide-[#f0f0ec]">
                {g.items.map((o) => (
                  <div key={o._id} onClick={() => setPeekRecord({ type: 'opportunity', id: o._id })} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-[#fafaf8] cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-[#1c1c1a]">{o.name}</div>
                      <div className="text-xs text-[#7c7c74]">{o.category} · {o.organization}{o.deadline ? ` · ${formatDate(o.deadline)}` : ''}</div>
                    </div>
                    <div className="flex items-center gap-2"><StatusBadge status={o.status} />{o.deadline && <DeadlineBadge date={o.deadline} compact />}</div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-2.5 min-w-max items-start">
            {OPPORTUNITY_STATUSES.map((st) => {
              const items = filtered.filter((o) => o.status === st);
              return (
                <div key={st} className="w-60 shrink-0 rounded-lg border border-[#e8e8e3] bg-[#fafaf8] p-2 space-y-2">
                  <div className="flex items-center justify-between px-1"><span className="text-[11px] font-medium text-[#40403b]">{st}</span><span className="font-mono text-[10px] text-[#8c8c84]">{items.length}</span></div>
                  {items.map((o) => (
                    <div key={o._id} onClick={() => setPeekRecord({ type: 'opportunity', id: o._id })} className="p-2.5 rounded-md border border-[#e5e5e0] bg-white hover:border-[#c6c6be] cursor-pointer space-y-1.5">
                      <div className="text-[10px] text-[#8a5c16] font-medium">{o.category}</div>
                      <div className="text-[13px] font-medium text-[#1c1c1a]">{o.name}</div>
                      <div className="flex items-center justify-between gap-1"><PriorityBadge priority={o.priority} />{o.deadline && <DeadlineBadge date={o.deadline} compact />}</div>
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
