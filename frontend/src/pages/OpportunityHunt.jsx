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
import { IconPlus, IconSearch, IconTable, IconCalendar, IconBoard, IconLantern, IconArrowUpRight, IconTrash, IconEdit } from '../Components/ui/Icons';

export default function OpportunityHunt() {
  const { opportunities, viewPrefs, saveViewPref, openQuickAdd, openEdit, setPeekRecord, updateOpportunity, deleteOpportunity, confirm, pushToast } = useArchive();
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
      { label: 'Overdue / Today', items: [], dot: '#AD6878' },
      { label: 'Next 7 Days', items: [], dot: '#B9973B' },
      { label: 'Next 30 Days', items: [], dot: '#5C87AF' },
      { label: 'Later / Open', items: [], dot: '#658E5D' },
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
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-5">
      <PageHeader
        icon={IconLantern}
        eyebrow="Opportunities"
        character="lantern"
        characterAnimation="glow"
        title="Doors worth keeping open."
        count={filtered.length}
        countTone="amber"
        subtitle="Internships, scholarships, fellowships and events."
        actions={
          <>
            <ViewSwitcher
              tone="sage"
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

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-3.5 h-3.5 text-[var(--ink-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search opportunities..." className="nb-input pl-8" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="nb-input w-auto">
          <option value="All">Status: All</option>
          {OPPORTUNITY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="nb-input w-auto">
          <option value="All">Category: All</option>
          {OPPORTUNITY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          character="lantern"
          actionTone="primary"
          title="No opportunities saved."
          message="Save programs and deadlines worth pursuing."
          actionLabel="Add Opportunity"
          onAction={() => openQuickAdd('opportunity')}
        />
      ) : view === 'table' ? (
        <>
          <div className="md:hidden ed-card divide-y divide-[var(--border-light)] overflow-hidden">
            {filtered.map((o) => (
              <div
                key={o._id}
                onClick={() => setPeekRecord({ type: 'opportunity', id: o._id })}
                className="p-4 space-y-2 hover:bg-[#FAFAF8] cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-[15.5px] font-semibold text-[var(--ink-primary)] truncate">{o.name}</h3>
                    <div className="text-[13px] text-[var(--ink-muted)] truncate">{o.organization}</div>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                  <CategoryBadge tone="neutral">{o.category}</CategoryBadge>
                  <PriorityBadge priority={o.priority} />
                  {o.reward && <span className="font-mono text-[var(--ink-secondary)]">{o.reward}</span>}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div>{o.deadline ? <DeadlineBadge date={o.deadline} compact /> : <span className="text-[12px] text-[var(--ink-faint)]">{relativeTime(o.updatedAt || o.createdAt)}</span>}</div>
                  <div className="inline-flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => openEdit('opportunity', o)} className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-alt)] cursor-pointer" aria-label="Edit opportunity" title="Edit"><IconEdit className="w-3.5 h-3.5" /></button>
                    <Link to={`/opportunities/${o._id}`} className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-alt)]"><IconArrowUpRight className="w-4 h-4" /></Link>
                    <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${o.name}"?`, message: 'Remove permanently.', confirmLabel: 'Delete', tone: 'danger' })) await deleteOpportunity(o._id); }} className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-muted)] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)]" aria-label="Delete opportunity"><IconTrash className="w-3.5 h-3.5" /></button>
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
                    <td><div className="text-[14px] font-semibold text-[var(--ink-primary)]">{o.name}</div><div className="text-[12.5px] text-[var(--ink-muted)]">{o.organization}</div></td>
                    <td className="whitespace-nowrap"><CategoryBadge tone="neutral">{o.category}</CategoryBadge></td>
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
                        <button type="button" onClick={() => openEdit('opportunity', o)} className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0" title="Edit opportunity" aria-label="Edit opportunity"><IconEdit className="w-3.5 h-3.5" /></button>
                        <Link to={`/opportunities/${o._id}`} className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0"><IconArrowUpRight className="w-3.5 h-3.5" /></Link>
                        <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${o.name}"?`, message: 'Remove permanently.', confirmLabel: 'Delete', tone: 'danger' })) await deleteOpportunity(o._id); }} className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0 hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)]"><IconTrash className="w-3.5 h-3.5" /></button>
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
            <section key={g.label} className="space-y-2">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--ink-primary)] px-0.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: g.dot }} />
                {g.label} <span className="font-mono text-[11.5px] font-normal text-[var(--ink-faint)]">{g.items.length}</span>
              </div>
              <div className="ed-card divide-y divide-[var(--border-light)] overflow-hidden">
                {g.items.map((o) => (
                  <div key={o._id} onClick={() => setPeekRecord({ type: 'opportunity', id: o._id })} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-[#FAFAF8] cursor-pointer transition-colors">
                    <div>
                      <div className="text-[14.5px] font-semibold text-[var(--ink-primary)]">{o.name}</div>
                      <div className="text-[12.5px] text-[var(--ink-muted)]">{o.category} · {o.organization}{o.deadline ? ` · ${formatDate(o.deadline)}` : ''}</div>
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
                <div key={st} className="w-64 shrink-0 rounded-[10px] bg-[var(--bg-surface-alt)] border border-[var(--border-default)] p-2.5 space-y-2">
                  <div className="flex items-center justify-between px-1 py-0.5"><StatusBadge status={st} /><span className="font-mono text-[11px] text-[var(--ink-faint)] tabular-nums">{items.length}</span></div>
                  {items.map((o) => (
                    <div key={o._id} onClick={() => setPeekRecord({ type: 'opportunity', id: o._id })} className="ed-card-interactive p-3 cursor-pointer space-y-1.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <CategoryBadge tone="neutral">{o.category}</CategoryBadge>
                        <button type="button" onClick={(e) => { e.stopPropagation(); openEdit('opportunity', o); }} className="w-6 h-6 flex items-center justify-center rounded-[4px] text-[var(--ink-faint)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface-alt)] shrink-0 cursor-pointer" title="Edit opportunity" aria-label="Edit opportunity"><IconEdit className="w-3 h-3" /></button>
                      </div>
                      <div className="text-[14px] font-semibold text-[var(--ink-primary)] leading-snug">{o.name}</div>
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
