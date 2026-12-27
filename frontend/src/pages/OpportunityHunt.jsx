import { useState, useMemo } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { OPPORTUNITY_STATUSES, OPPORTUNITY_CATEGORIES, PRIORITIES, getPriorityRank, daysUntil, formatDate, relativeTime } from '../types/constants';
import PageHeader from '../Components/ui/PageHeader';
import CategoryBadge from '../Components/ui/CategoryBadge';
import StatusBadge from '../Components/ui/StatusBadge';
import PriorityBadge from '../Components/ui/PriorityBadge';
import DeadlineBadge from '../Components/ui/DeadlineBadge';
import EmptyState from '../Components/ui/EmptyState';
import { ViewSwitcher } from '../Components/ui/TableControls';
import { IconPlus, IconSearch, IconTable, IconCalendar, IconBoard, IconLantern, IconArrowUpRight, IconTrash } from '../Components/ui/Icons';

const OPP_SURFACES = [
  'var(--pastel-sage)',
  'var(--pastel-butter)',
  'var(--pastel-lavender)',
  'var(--pastel-blue)',
];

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
    const groups = [
      { label: 'Overdue / Today', items: [], dot: 'var(--pastel-rose-dot)' },
      { label: 'Next 7 Days', items: [], dot: 'var(--pastel-butter-dot)' },
      { label: 'Next 30 Days', items: [], dot: 'var(--pastel-blue-dot)' },
      { label: 'Later / Open', items: [], dot: 'var(--pastel-sage-dot)' },
    ];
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
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-5 pb-6 sm:py-7 space-y-5">
      <PageHeader
        icon={IconLantern}
        title="Opportunities"
        count={filtered.length}
        countTone="sage"
        subtitle="Hackathons, fellowships, research programs, grants, and scholarships"
        actions={
          <>
            <ViewSwitcher
              views={[
                { id: 'table', label: 'Table', icon: IconTable },
                { id: 'deadline', label: 'Deadlines', icon: IconCalendar },
                { id: 'board', label: 'Board', icon: IconBoard },
              ]}
              active={view}
              onChange={setView}
            />
            <button type="button" onClick={() => openQuickAdd('opportunity')} className="nb-btn-primary">
              <IconPlus className="w-3.5 h-3.5" /> Add Opportunity
            </button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-4 h-4 text-[var(--ink-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search opportunities..." className="nb-input pl-9" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="nb-input w-auto text-[13px]">
          <option value="All">Status: All</option>
          {OPPORTUNITY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="nb-input w-auto text-[13px]">
          <option value="All">Category: All</option>
          {OPPORTUNITY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IconLantern className="w-6 h-6" />}
          tone="sage"
          title="No opportunities tracked"
          message="Track fellowships, hackathons, grants, and upcoming deadlines."
          actionLabel="Add Opportunity"
          onAction={() => openQuickAdd('opportunity')}
        />
      ) : view === 'table' ? (
        <>
          {/* Mobile Pastel Opportunity Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((o, idx) => (
              <div
                key={o._id}
                onClick={() => setPeekRecord({ type: 'opportunity', id: o._id })}
                className="p-4 rounded-[20px] space-y-2.5 cursor-pointer transition-transform active:scale-[0.99]"
                style={{ backgroundColor: OPP_SURFACES[idx % OPP_SURFACES.length] }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-semibold text-[var(--ink-primary)] leading-snug truncate">{o.name}</h3>
                    <div className="text-[13px] text-[var(--ink-secondary)] truncate mt-0.5">{o.organization}</div>
                  </div>
                  <StatusBadge status={o.status} className="bg-[var(--bg-surface)]/80" />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <CategoryBadge tone="surface">{o.category}</CategoryBadge>
                  <PriorityBadge priority={o.priority} className="bg-[var(--bg-surface)]/75" />
                  {o.reward && <span className="font-mono text-[var(--ink-secondary)]">{o.reward}</span>}
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5">
                  <div>{o.deadline ? <DeadlineBadge date={o.deadline} compact /> : <span className="text-[12px] text-[var(--ink-secondary)]">{relativeTime(o.updatedAt || o.createdAt)}</span>}</div>
                  <div className="inline-flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                    <Link to={`/opportunities/${o._id}`} className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--ink-primary)] hover:bg-white/60"><IconArrowUpRight className="w-4 h-4" /></Link>
                    <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${o.name}"?`, message: 'Remove permanently.', confirmLabel: 'Delete' })) await deleteOpportunity(o._id); }} className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--danger-ink)] hover:bg-white/60" aria-label="Delete opportunity"><IconTrash className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block ed-card overflow-x-auto">
            <table className="nb-table">
              <thead>
                <tr><th>Opportunity</th><th>Category</th><th>Status</th><th>Priority</th><th>Deadline</th><th>Reward</th><th>Updated</th><th className="text-right">Actions</th></tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o._id} onClick={() => setPeekRecord({ type: 'opportunity', id: o._id })} className="cursor-pointer">
                    <td><div className="text-[15px] font-semibold text-[var(--ink-primary)]">{o.name}</div><div className="text-[13px] text-[var(--ink-secondary)]">{o.organization}</div></td>
                    <td className="whitespace-nowrap"><CategoryBadge tone="butter">{o.category}</CategoryBadge></td>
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
                    <td className="font-mono text-[12px] text-[var(--ink-secondary)] whitespace-nowrap">{o.reward || '—'}</td>
                    <td className="font-mono text-[12px] text-[var(--ink-faint)] whitespace-nowrap">{relativeTime(o.updatedAt || o.createdAt)}</td>
                    <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-0.5">
                        <Link to={`/opportunities/${o._id}`} className="nb-btn-ghost w-8 h-8 px-0"><IconArrowUpRight className="w-4 h-4" /></Link>
                        <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${o.name}"?`, message: 'Remove permanently.', confirmLabel: 'Delete' })) await deleteOpportunity(o._id); }} className="nb-btn-ghost w-8 h-8 px-0 hover:text-[var(--danger-ink)]"><IconTrash className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : view === 'deadline' ? (
        <div className="space-y-5">
          {deadlineGroups.map((g) => g.items.length > 0 && (
            <section key={g.label} className="space-y-2.5">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--ink-primary)] px-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: g.dot }} />
                {g.label} <span className="font-mono text-[12px] font-normal text-[var(--ink-faint)]">{g.items.length}</span>
              </div>
              <div className="ed-card divide-y divide-[var(--border-light)] overflow-hidden">
                {g.items.map((o) => (
                  <div key={o._id} onClick={() => setPeekRecord({ type: 'opportunity', id: o._id })} className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 hover:bg-[var(--bg-surface-alt)] cursor-pointer transition-colors">
                    <div>
                      <div className="text-[15px] font-semibold text-[var(--ink-primary)]">{o.name}</div>
                      <div className="text-[13px] text-[var(--ink-secondary)]">{o.category} · {o.organization}{o.deadline ? ` · ${formatDate(o.deadline)}` : ''}</div>
                    </div>
                    <div className="flex items-center gap-2"><StatusBadge status={o.status} />{o.deadline && <DeadlineBadge date={o.deadline} compact />}</div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto pb-4 no-scrollbar">
          <div className="flex gap-3 min-w-max items-start">
            {OPPORTUNITY_STATUSES.map((st) => {
              const items = filtered.filter((o) => o.status === st);
              return (
                <div key={st} className="w-64 shrink-0 rounded-[20px] bg-[var(--bg-surface-alt)] p-3 space-y-2.5">
                  <div className="flex items-center justify-between px-1"><StatusBadge status={st} /><span className="font-mono text-[11px] text-[var(--ink-faint)]">{items.length}</span></div>
                  {items.map((o) => (
                    <div key={o._id} onClick={() => setPeekRecord({ type: 'opportunity', id: o._id })} className="ed-card p-3.5 cursor-pointer space-y-2 active:scale-[0.99] transition-transform">
                      <CategoryBadge tone="butter">{o.category}</CategoryBadge>
                      <div className="text-[15px] font-semibold text-[var(--ink-primary)] leading-snug">{o.name}</div>
                      <div className="flex items-center justify-between gap-1"><PriorityBadge priority={o.priority} />{o.deadline && <DeadlineBadge date={o.deadline} compact />}</div>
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
