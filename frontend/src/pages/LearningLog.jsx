import { useState, useMemo } from 'react';
import { useArchive } from '../data/archiveStore';
import { useWorld } from '../Components/world/WorldEffects';
import { LEARNING_TYPES, PRIORITIES, formatDate, relativeTime } from '../types/constants';
import PageHeader from '../Components/ui/PageHeader';
import CategoryBadge from '../Components/ui/CategoryBadge';
import StatusBadge from '../Components/ui/StatusBadge';
import PriorityBadge from '../Components/ui/PriorityBadge';
import EmptyState from '../Components/ui/EmptyState';
import { ViewSwitcher } from '../Components/ui/TableControls';
import { IconPlus, IconSearch, IconBook, IconTable, IconList, IconExternal, IconTrash, IconEdit } from '../Components/ui/Icons';

export default function LearningLog() {
  const { learningLogs, viewPrefs, saveViewPref, openQuickAdd, openEdit, setPeekRecord, updateLearningLog, deleteLearningLog, confirm, pushToast } = useArchive();
  const { celebrate } = useWorld();
  const view = viewPrefs.learning || 'table';
  const setView = (v) => saveViewPref('learning', v);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const filtered = useMemo(() => {
    return learningLogs
      .filter((l) => (typeFilter === 'All' || l.type === typeFilter) && (!search || `${l.title} ${l.summary || ''} ${l.takeaways || ''}`.toLowerCase().includes(search.toLowerCase())))
      .sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));
  }, [learningLogs, typeFilter, search]);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-5">
      <PageHeader
        icon={IconBook}
        eyebrow="Learning Journal"
        character="cat"
        title="Things worth remembering."
        count={filtered.length}
        countTone="amber"
        subtitle="Your learning journey."
        actions={
          <>
            <ViewSwitcher tone="rose" views={[{ id: 'table', label: 'Table', icon: IconTable }, { id: 'list', label: 'Notes', icon: IconList }]} active={view} onChange={setView} />
            <button type="button" onClick={() => openQuickAdd('learning')} className="nb-btn-primary"><IconPlus className="w-3.5 h-3.5" /> Log Entry</button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <IconSearch className="w-3.5 h-3.5 text-[var(--ink-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notes..." className="nb-input pl-8" />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="nb-input w-auto"><option value="All">Type: All</option>{LEARNING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          character="cat"
          actionTone="primary"
          title="No notes yet."
          message="Capture concepts, links and takeaways."
          actionLabel="Log Entry"
          onAction={() => openQuickAdd('learning')}
        />
      ) : view === 'table' ? (
        <>
          <div className="md:hidden ed-card divide-y divide-[var(--border-light)] overflow-hidden">
            {filtered.map((l) => (
              <div
                key={l._id}
                onClick={() => setPeekRecord({ type: 'learning', id: l._id })}
                className="p-4 space-y-2 hover:bg-[#FAFAF8] cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-[15.5px] font-semibold text-[var(--ink-primary)] leading-snug">{l.title}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <CategoryBadge tone="neutral">{l.type}</CategoryBadge>
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">{formatDate(l.date)}</span>
                    </div>
                  </div>
                  <StatusBadge status={l.status} />
                </div>
                {l.summary && <p className="text-[13.5px] text-[var(--ink-muted)] line-clamp-2 leading-relaxed">{l.summary}</p>}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <PriorityBadge priority={l.priority || 'Medium'} />
                  <div className="inline-flex gap-0.5" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => openEdit('learning', l)} className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-alt)] cursor-pointer" title="Edit log" aria-label="Edit log"><IconEdit className="w-3.5 h-3.5" /></button>
                    {l.url && <a href={l.url} target="_blank" rel="noopener noreferrer" className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-alt)]"><IconExternal className="w-4 h-4" /></a>}
                    <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${l.title}"?`, message: 'Remove entry permanently.', confirmLabel: 'Delete', tone: 'danger' })) await deleteLearningLog(l._id); }} className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-muted)] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)]" aria-label="Delete log"><IconTrash className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block ed-card overflow-x-auto">
            <table className="nb-table">
              <thead><tr><th>Title</th><th>Type</th><th>Status</th><th>Priority</th><th>Date</th><th>Skills</th><th>Updated</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l._id} onClick={() => setPeekRecord({ type: 'learning', id: l._id })} className="cursor-pointer">
                    <td><div className="text-[14px] font-semibold text-[var(--ink-primary)]">{l.title}</div>{l.summary && <div className="text-[12.5px] text-[var(--ink-muted)] truncate max-w-[300px]">{l.summary}</div>}</td>
                    <td><CategoryBadge tone="neutral">{l.type}</CategoryBadge></td>
                    <td onClick={(e) => e.stopPropagation()}><select value={l.status} onChange={(e) => { updateLearningLog(l._id, { status: e.target.value }); pushToast(`Status → ${e.target.value}`, 'success'); if (e.target.value === 'Completed') celebrate({ character: 'cat', title: 'Milestone completed.', subtitle: l.title, xp: 45 }); }} className="nb-select-inline"><option value="Queued">Queued</option><option value="In Progress">In Progress</option><option value="Completed">Completed</option></select></td>
                    <td onClick={(e) => e.stopPropagation()}><select value={l.priority || 'Medium'} onChange={(e) => updateLearningLog(l._id, { priority: e.target.value })} className="nb-select-inline">{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select></td>
                    <td className="font-mono text-[12px] text-[var(--ink-muted)] whitespace-nowrap">{formatDate(l.date)}</td>
                    <td><div className="flex flex-wrap gap-1">{(l.skills || []).slice(0, 2).map((s) => <span key={s} className="px-2 py-0.5 rounded-[5px] bg-[var(--bg-surface-alt)] text-[11px] text-[var(--ink-secondary)]">{s}</span>)}</div></td>
                    <td className="font-mono text-[12px] text-[var(--ink-faint)] whitespace-nowrap">{relativeTime(l.updatedAt || l.createdAt)}</td>
                    <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex gap-0.5">
                        <button type="button" onClick={() => openEdit('learning', l)} className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0" title="Edit log" aria-label="Edit log"><IconEdit className="w-3.5 h-3.5" /></button>
                        {l.url && <a href={l.url} target="_blank" rel="noopener noreferrer" className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0"><IconExternal className="w-3.5 h-3.5" /></a>}
                        <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${l.title}"?`, message: 'Remove entry permanently.', confirmLabel: 'Delete', tone: 'danger' })) await deleteLearningLog(l._id); }} className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0 hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)]"><IconTrash className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((l) => (
            <div
              key={l._id}
              onClick={() => setPeekRecord({ type: 'learning', id: l._id })}
              className="tone-rose ed-pastel-card p-5 cursor-pointer space-y-2.5 flex flex-col"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CategoryBadge tone="neutral">{l.type}</CategoryBadge>
                  <span className="font-mono text-[11.5px] text-[var(--ink-faint)]">{formatDate(l.date)}</span>
                </div>
                <StatusBadge status={l.status} />
              </div>
              <h2 className="text-[16px] font-semibold text-[var(--ink-primary)] leading-snug">{l.title}</h2>
              {l.summary && <p className="text-[13.5px] text-[var(--ink-muted)] line-clamp-2 leading-relaxed">{l.summary}</p>}
              {l.takeaways && (
                <div className="p-3 rounded-[7px] bg-[var(--accent-orange-tint)] border border-[var(--accent-orange-border)] text-[13px] text-[var(--ink-primary)] leading-relaxed">
                  {l.takeaways}
                </div>
              )}
              <div className="pt-1 mt-auto flex items-center justify-between gap-2">
                <PriorityBadge priority={l.priority || 'Medium'} />
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); openEdit('learning', l); }}
                  className="nb-btn-ghost h-7 min-h-[28px] px-2 text-[12px]"
                >
                  <IconEdit className="w-3 h-3" /> Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
